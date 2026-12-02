import { AlertTriangle, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import PrimaryButton from './PrimaryButton';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  details = [],
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
}) {
  const isDanger = variant === 'danger';

  return (
    <Modal isOpen={isOpen} onClose={loading ? undefined : onClose} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              isDanger
                ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                : 'border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#22D3EE]'
            }`}
          >
            {isDanger ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">{title}</h3>
            {message && <p className="mt-1 text-sm text-[#94A3B8]">{message}</p>}
          </div>
        </div>

        {details.length > 0 && (
          <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-sm">
            {details.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">{item.label}</span>
                <span className="font-medium text-[#F8FAFC]">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <PrimaryButton
            variant="secondary"
            onClick={onClose}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {cancelLabel}
          </PrimaryButton>
          <PrimaryButton
            variant={isDanger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            className="w-full sm:w-auto"
          >
            {confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}
