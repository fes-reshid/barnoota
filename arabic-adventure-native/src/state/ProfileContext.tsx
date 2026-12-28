import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { defaultProfile, loadProfile, Profile, saveProfile } from './profile';

interface ProfileStore {
  loading: boolean;
  profile: Profile | null;
  create: (name: string, avatar: string) => void;
  update: <T>(change: (draft: Profile) => T) => T;
}

const Ctx = createContext<ProfileStore | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  // Several updates can happen in one tap, before React re-renders.
  const latest = useRef<Profile | null>(null);

  const commit = useCallback((next: Profile) => {
    latest.current = next;
    setProfile(next);
    saveProfile(next);
  }, []);

  useEffect(() => {
    loadProfile().then((saved) => {
      latest.current = saved;
      setProfile(saved);
      setLoading(false);
    });
  }, []);

  // Both must keep the same identity across saves: screens call update() from
  // effects that depend on it.
  const create = useCallback((name: string, avatar: string) => commit(defaultProfile(name, avatar)), [commit]);
  const update = useCallback(<T,>(change: (draft: Profile) => T): T => {
    const draft: Profile = JSON.parse(JSON.stringify(latest.current));
    const result = change(draft);
    commit(draft);
    return result;
  }, [commit]);

  const store = useMemo(() => ({ loading, profile, create, update }), [loading, profile, create, update]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useProfileStore(): ProfileStore {
  const store = useContext(Ctx);
  if (!store) throw new Error('useProfileStore needs a ProfileProvider');
  return store;
}

/* For screens that are only reachable once a profile exists. */
export function useProfile(): { profile: Profile; update: ProfileStore['update'] } {
  const { profile, update } = useProfileStore();
  return { profile: profile!, update };
}
