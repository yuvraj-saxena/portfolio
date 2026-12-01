"use client";
import { useEffect, useRef } from "react";
import { DitherBand } from "@/components/DitherBand";

type Props = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  children: React.ReactNode;
};

/**
 * Native <dialog> opened with showModal(): focus is trapped, Escape closes it,
 * and focus returns to the opening button. Clicking the backdrop also closes it.
 */
export function ProjectDialog({ open, onClose, titleId, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="project-dialog"
    >
      <DitherBand color="255,90,31" max={0.45} className="h-5 w-full" />  
      {children}
    </dialog>
  );
}