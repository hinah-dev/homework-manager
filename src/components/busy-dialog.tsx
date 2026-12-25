"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Spinner } from "./loading";

/** 置いてある間、画面のほかの所を押せなくする。終わったら外す */
export function BusyDialog({ title, children }: { title: string; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // タブを閉じたり読み込み直したりする前に、ブラウザに確かめさせる
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      element?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="m-auto w-[min(26rem,90vw)] rounded-lg p-8 text-center backdrop:bg-black/50"
      // Esc では閉じない
      onKeyDown={(e) => e.key === "Escape" && e.preventDefault()}
      onCancel={(e) => e.preventDefault()}
    >
      <p role="status" className="text-lg font-bold">
        <Spinner />
        {title}
      </p>
      {children}
    </dialog>
  );
}
