import { useEffect } from 'react';
import { X } from 'lucide-react';

// Accessible modal dialog supporting Escape-key dismissal and configurable width.
export default function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090909]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full ${maxWidth} rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl`}
      >
        {(title || subtitle || onClose) && (
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              {title && <h3 className="text-lg font-semibold text-[#090909]">{title}</h3>}
              {subtitle && <p className="mt-1 text-xs text-[#6B7280]">{subtitle}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-[#6B7280] transition-colors hover:bg-[#F8F9FA] hover:text-[#090909]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
