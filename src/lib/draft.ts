"use client";

import { useRef, useState, useSyncExternalStore } from "react";

const PREFIX = "draft:";
type Stored<T> = { base: string; value: Partial<T> };

function read<T>(key: string): Stored<T> | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? "null");
  } catch {
    return null;
  }
}

/** 画面の外から下書きを作る。残せなければ false */
export function writeDraft<T extends object>(key: string, initial: T, patch: Partial<T>): boolean {
  try {
    const stored = { base: JSON.stringify(initial), value: { ...initial, ...patch } };
    localStorage.setItem(PREFIX + key, JSON.stringify(stored));
    return true;
  } catch {
    return false;
  }
}

export const readDraft = <T>(key: string) => read<T>(key)?.value ?? null;

export function removeDraft(key: string) {
  localStorage.removeItem(PREFIX + key);
}

/** 下書きが残っているキーの一覧 */
export function draftKeys(): string[] {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .map((k) => k.slice(PREFIX.length));
  } catch {
    return [];
  }
}

/** 下書きを残した後に増えた項目は、違いに数えない */
function isOutdated<T extends object>(base: string, initial: T) {
  try {
    return JSON.stringify({ ...initial, ...JSON.parse(base) }) !== JSON.stringify(initial);
  } catch {
    return true;
  }
}

const subscribe = () => () => {};

/** 端末に残した下書きはサーバーから見えないので、ブラウザで動き始めたかを確かめてから読む */
export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/**
 * 保存していない入力をこの端末に残す。別の画面へ移っても、戻れば続きから書ける。
 * useHydrated が true になってから使う。
 */
export function useDraft<T extends object>(key: string, initial: T) {
  const [stored] = useState(() => read<T>(key));
  const [value, setValue] = useState<T>(() => ({ ...initial, ...stored?.value }));
  const [saved, setSaved] = useState(initial);
  const [restored, setRestored] = useState(stored !== null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(value);

  function store(next: T, base: T) {
    const baseJson = JSON.stringify(base);
    try {
      if (JSON.stringify(next) === baseJson) localStorage.removeItem(PREFIX + key);
      else localStorage.setItem(PREFIX + key, JSON.stringify({ base: baseJson, value: next }));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return {
    value,
    dirty: JSON.stringify(value) !== JSON.stringify(saved),
    /** 前に書きかけた内容を出しているか */
    restored,
    /** 書きかけた後に、保存されている側の内容が変わったか */
    outdated: restored && stored !== null && isOutdated(stored.base, initial),
    /** 端末に残せなかったか */
    failed,
    update(patch: Partial<T>) {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setValue(next);
      store(next, saved);
    },
    /** 送った内容が保存できた。送った後の変更は下書きに残る */
    markSaved(sent: T) {
      setSaved(sent);
      setRestored(false);
      store(latest.current, sent);
    },
    discard() {
      latest.current = saved;
      setValue(saved);
      setRestored(false);
      store(saved, saved);
    },
  };
}
