package com.arabicadventurenative

import android.content.res.Configuration
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.uimanager.DisplayMetricsHolder

class MainActivity : ReactActivity() {

  private var textScale = 0f
  private var density = 0

  /**
   * react-native-screens cannot rebuild its screens from Android's saved state: passing it on
   * crashes the app when it is reopened after Android closed it in the background, or after the
   * text size or language changes. The app keeps the child's place itself, so nothing is lost.
   */
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    textScale = resources.configuration.fontScale
    density = resources.configuration.densityDpi
  }

  /**
   * React Native keeps the text sizes it measured earlier, so after a change of text or display
   * size the words would be cut off. Reloading measures them again.
   */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    if (newConfig.fontScale != textScale || newConfig.densityDpi != density) {
      textScale = newConfig.fontScale
      density = newConfig.densityDpi
      DisplayMetricsHolder.initDisplayMetrics(this)
      reactHost?.reload("Text or display size changed")
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "ArabicAdventureNative"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
