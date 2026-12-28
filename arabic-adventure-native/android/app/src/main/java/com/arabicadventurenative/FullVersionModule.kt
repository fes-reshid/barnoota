package com.arabicadventurenative

import android.os.Handler
import android.os.Looper
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.BillingClient.ProductType
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.Purchase.PurchaseState
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/** The one thing the app sells: the full version, a one-time purchase through Google Play. */
private const val PRODUCT = "full_version"

class FullVersionModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context), PurchasesUpdatedListener {

  // Google's library answers on several threads, so everything here runs on the main one.
  private val main = Handler(Looper.getMainLooper())
  private val waiting = mutableListOf<(BillingResult) -> Unit>()
  private var buying: Promise? = null

  private val billing by lazy {
    BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .build()
  }

  override fun getName() = "FullVersion"

  /** Resolves with owned, pending and price (null when Google Play has none for this phone). */
  @ReactMethod
  fun check(promise: Promise) = connected(promise) {
    val query = QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build()
    billing.queryPurchasesAsync(query) { result, purchases ->
      main.post {
        if (!result.ok) {
          fail(promise, result)
        } else {
          val mine = purchases.filter { PRODUCT in it.products }
          mine.forEach(::acknowledge)
          product { _, details ->
            promise.resolve(
                Arguments.createMap().apply {
                  putBoolean("owned", mine.any { it.purchaseState == PurchaseState.PURCHASED })
                  putBoolean("pending", mine.any { it.purchaseState == PurchaseState.PENDING })
                  putString("price", details?.oneTimePurchaseOfferDetails?.formattedPrice)
                })
          }
        }
      }
    }
  }

  /** Opens Google Play's payment sheet, and resolves when it closes. Call check() to see the outcome. */
  @ReactMethod
  fun buy(promise: Promise) = connected(promise) {
    product { result, details ->
      val activity = context.currentActivity
      if (details == null || activity == null) {
        fail(promise, result)
      } else {
        val item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details)
        details.oneTimePurchaseOfferDetails?.offerToken?.takeIf { it.isNotEmpty() }?.let(item::setOfferToken)
        buying?.resolve(null)
        buying = promise
        val opened = billing.launchBillingFlow(
            activity,
            BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(item.build())).build())
        if (!opened.ok) onPurchasesUpdated(opened, null)
      }
    }
  }

  override fun onPurchasesUpdated(result: BillingResult, purchases: List<Purchase>?) {
    main.post {
      purchases?.forEach(::acknowledge)
      val promise = buying
      buying = null
      when (result.responseCode) {
        BillingResponseCode.OK,
        BillingResponseCode.USER_CANCELED,
        BillingResponseCode.ITEM_ALREADY_OWNED -> promise?.resolve(null)
        else -> promise?.let { fail(it, result) }
      }
    }
  }

  /** Google gives the money back after three days if the app does not do this. check() tries again. */
  private fun acknowledge(purchase: Purchase) {
    if (purchase.purchaseState != PurchaseState.PURCHASED || purchase.isAcknowledged) return
    billing.acknowledgePurchase(
        AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()) {}
  }

  private fun product(done: (BillingResult, ProductDetails?) -> Unit) {
    val item = QueryProductDetailsParams.Product.newBuilder()
        .setProductId(PRODUCT).setProductType(ProductType.INAPP).build()
    val query = QueryProductDetailsParams.newBuilder().setProductList(listOf(item)).build()
    billing.queryProductDetailsAsync(query) { result, found ->
      main.post { done(result, found.productDetailsList.firstOrNull()) }
    }
  }

  private fun connected(promise: Promise, work: () -> Unit) {
    main.post {
      if (billing.isReady) {
        work()
      } else {
        waiting += { result -> if (result.ok) work() else fail(promise, result) }
        if (waiting.size == 1) connect()
      }
    }
  }

  private fun connect() {
    fun answer(result: BillingResult) {
      main.post {
        val all = waiting.toList()
        waiting.clear()
        all.forEach { it(result) }
      }
    }
    billing.startConnection(
        object : BillingClientStateListener {
          override fun onBillingSetupFinished(result: BillingResult) = answer(result)

          override fun onBillingServiceDisconnected() =
              answer(BillingResult.newBuilder().setResponseCode(BillingResponseCode.SERVICE_DISCONNECTED).build())
        })
  }

  private val BillingResult.ok get() = responseCode == BillingResponseCode.OK

  private fun fail(promise: Promise, result: BillingResult) =
      promise.reject("billing_${result.responseCode}", result.debugMessage)
}

class FullVersionPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext) = listOf(FullVersionModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}
