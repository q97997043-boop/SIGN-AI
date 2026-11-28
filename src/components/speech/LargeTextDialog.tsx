"use client";
import { useEffect, useRef } from "react";
import { XIcon } from "@/components/icons";

/** Full-screen high-contrast text to show a conversation partner. */
export function LargeTextDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
    return () => d?.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="Matn katta shriftda"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-brand-900 p-0 text-white backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col">
        <div className="flex justify-end p-4">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white px-5 text-lg font-bold text-brand-900"
            autoFocus
          >
            <XIcon /> Yopish
          </button>
        </div>
        <p className="flex flex-1 items-center justify-center overflow-auto px-6 pb-10 text-center text-5xl leading-tight font-extrabold break-words sm:text-7xl">
          {text}
        </p>
      </div>
    </dialog>
  );
}
