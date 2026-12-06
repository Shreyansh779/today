import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** Deadlines the student peeled off. Persisted by event id. */
const K = 'myupesx.hiddenDeadlines';
const subs = new Set<(s: Set<number>) => void>();
let ids = new Set<number>();
let loaded = false;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(K);
    if (raw) ids = new Set(JSON.parse(raw));
    subs.forEach((f) => f(ids));
  } catch {
    /* empty is fine */
  }
}

function save() {
  AsyncStorage.setItem(K, JSON.stringify([...ids])).catch(() => {});
  subs.forEach((f) => f(new Set(ids)));
}

export function useHiddenDeadlines() {
  const [set, setSet] = useState(ids);
  useEffect(() => {
    subs.add(setSet);
    load();
    return () => {
      subs.delete(setSet);
    };
  }, []);
  const hide = useCallback((id: number) => {
    ids = new Set(ids).add(id);
    save();
  }, []);
  const unhide = useCallback((id: number) => {
    const n = new Set(ids);
    n.delete(id);
    ids = n;
    save();
  }, []);
  const unhideAll = useCallback(() => {
    ids = new Set();
    save();
  }, []);
  return { hidden: set, hide, unhide, unhideAll };
}
