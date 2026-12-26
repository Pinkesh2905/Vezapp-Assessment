'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** A sheet from the bottom on phones, a window in the middle on larger screens. Long content scrolls inside it. */
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab' || !boxRef.current) return;
      const items = [...boxRef.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea')];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    boxRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      before?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/45 backdrop-blur-[3px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col enter overflow-hidden rounded-t-2xl bg-white shadow-raised outline-none focus-visible:outline-none sm:rounded-2xl"
      >
        <div className="flex items-center justify-between py-3 pl-6 pr-3">
          <h2 className="text-xl font-bold text-gray-950">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 active:bg-gray-200">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-6 pb-6 pt-1">{children}</div>
        {footer && (
          <div className="grid grid-cols-2 gap-2 border-t border-gray-100 px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:flex sm:justify-end">{footer}</div>
        )}
      </div>
    </div>
  );
};
