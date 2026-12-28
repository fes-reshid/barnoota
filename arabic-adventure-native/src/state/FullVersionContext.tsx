import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'arabic-adventure-full-version';

interface PlayAnswer { owned: boolean; pending: boolean; price: string | null }
const play: { check: () => Promise<PlayAnswer>; buy: () => Promise<null> } | undefined = NativeModules.FullVersion;

interface FullVersion {
  /** Bought: no ads anywhere. The lessons are the same either way. */
  full: boolean;
  /** Google Play has answered, or can't: until then nobody is shown an ad they may have paid to remove. */
  checked: boolean;
  /** Paid for, but waiting for the payment or for a family member's approval. */
  pending: boolean;
  /** The price in the family's own currency, or null when it can't be bought right now. */
  price: string | null;
  check: () => Promise<void>;
  buy: () => Promise<void>;
}

const Ctx = createContext<FullVersion | null>(null);

export function FullVersionProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState({ full: false, checked: false, pending: false, price: null as string | null });

  /* Google Play is the one that knows, and it also reports refunds. When it can't be
     reached, the last answer still counts, so a family that has paid sees no ads offline. */
  const check = useCallback(async () => {
    try {
      if (!play) throw new Error('No Google Play on this device');
      const { owned, pending, price } = await play.check();
      setState({ full: owned, checked: true, pending, price });
      await AsyncStorage.setItem(KEY, owned ? 'yes' : 'no');
    } catch {
      setState((s) => ({ ...s, checked: true, price: null }));
    }
  }, []);

  const buy = useCallback(async () => {
    try { await play?.buy(); } finally { await check(); }
  }, [check]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setState((s) => ({ ...s, full: v === 'yes' })), () => {})
      .then(() => { setLoaded(true); check(); });
    // An approval can arrive while the app is in the background.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [check]);

  const value = useMemo(() => ({ ...state, check, buy }), [state, check, buy]);
  return <Ctx.Provider value={value}>{loaded ? children : null}</Ctx.Provider>;
}

export function useFullVersion(): FullVersion {
  const value = useContext(Ctx);
  if (!value) throw new Error('useFullVersion needs a FullVersionProvider');
  return value;
}
