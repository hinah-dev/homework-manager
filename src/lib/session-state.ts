"use client";

import { useMemo, useSyncExternalStore } from "react";

const PREFIX = "view:";
/** sessionStorage を使えないブラウザでも、画面を移る間は残す */
const memory = new Map<string, string>();
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(PREFIX + key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function parse<T extends object>(raw: string | null, initial: T): T {
  if (raw === null) return initial;
  try {
    return { ...initial, ...JSON.parse(raw) };
  } catch {
    return initial;
  }
}

/**
 * 絞り込みのような、画面の見方を残す。別の画面へ移って戻っても続きから見られ、
 * タブを閉じると消える。initial は、描くたびに変わらない値にする。
 */
export function useSessionState<T extends object>(key: string, initial: T) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const value = useMemo(() => parse(raw, initial), [raw, initial]);

  function update(patch: Partial<T>) {
    const next = JSON.stringify({ ...parse(read(key), initial), ...patch });
    memory.set(key, next);
    try {
      sessionStorage.setItem(PREFIX + key, next);
    } catch {
      // memory に残っている
    }
    listeners.forEach((listener) => listener());
  }

  return [value, update] as const;
}
