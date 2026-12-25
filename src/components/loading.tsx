"use client";

import { useLinkStatus } from "next/link";

/** 読み込み中の丸い印。文字の横に置く */
export function Spinner() {
  return <span className="spinner" aria-hidden />;
}

/** 移動した直後、次の画面が届くまで出す */
export function Loading() {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-24">
      <Spinner />
      読み込み中…
    </p>
  );
}

/** Link の中に置くと、押してから画面が変わるまで印を出す */
export function LinkSpinner() {
  const { pending } = useLinkStatus();
  return (
    <span className={`ml-1 ${pending ? "" : "invisible"}`}>
      <Spinner />
    </span>
  );
}
