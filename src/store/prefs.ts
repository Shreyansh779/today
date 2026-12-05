import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { PackPref } from '../theme/tokens';

/**
 * Small UI preferences kept on the phone: sticker pack, where you dragged
 * stickers, your note per subject, and which badges you've already seen.
 * Same store shape as marks.ts.
 */
export type Prefs = {
  pack: PackPref;
  pos: Record<string, { x: number; y: number }>;
  notes: Record<string, string>;
  seenBadges: string[];
};
const K = 'myupesx.prefs';

let prefs: Prefs = { pack: 'auto', pos: {}, notes: {}, seenBadges: [] };
let loaded = false;
let ready = false;
let early: Partial<Prefs> = {}; // changes made before storage was read; they win over what's stored
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(K)
    .then((raw) => {
      if (raw) prefs = { ...prefs, ...JSON.parse(raw), ...early };
      ready = true;
      if (Object.keys(early).length) AsyncStorage.setItem(K, JSON.stringify(prefs)).catch(() => {});
      emit();
    })
    .catch(() => {
      ready = true;
    });
}

const subscribe = (f: () => void) => {
  load();
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export function setPrefs(patch: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  const change = typeof patch === 'function' ? patch(prefs) : patch;
  prefs = { ...prefs, ...change };
  if (!ready) early = { ...early, ...change };
  else AsyncStorage.setItem(K, JSON.stringify(prefs)).catch(() => {});
  emit();
}

export function usePrefs(): Prefs {
  const get = () => prefs;
  return useSyncExternalStore(subscribe, get, get); // 3rd arg: web static rendering needs a server snapshot
}
