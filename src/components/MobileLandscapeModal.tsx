import React, { useEffect, useState } from 'react';
import { EyeOff } from 'lucide-react';

interface MobileLandscapeModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const MobileLandscapeModal: React.FC<MobileLandscapeModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerExtra,
  children,
}) => {
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : true
  );

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortraitViewport(window.innerHeight > window.innerWidth);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    const orientationApi = (window.screen as unknown as {
      orientation?: { lock?: (orientation: string) => Promise<void>; unlock?: () => void };
    })?.orientation;
    orientationApi?.lock?.('landscape').catch(() => {});

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      try {
        orientationApi?.unlock?.();
      } catch {
        // Ignore on unsupported browsers
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={
          isPortraitViewport
            ? 'w-[100dvh] h-[100dvw] shrink-0 rotate-90 bg-white flex flex-col overflow-hidden'
            : 'w-full h-full bg-white flex flex-col overflow-hidden'
        }
      >
        <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 truncate">{title}</span>
            {subtitle && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-[11px] text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                  {subtitle}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerExtra}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Sembunyikan</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 p-1.5 sm:p-2 overflow-auto overscroll-contain touch-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
