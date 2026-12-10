import { AlertTriangle, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import PrimaryButton from './PrimaryButton';

// Reusable confirmation modal displaying key-value summary details before destructive or financial actions.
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
                ? 'border-red-200 bg-red-50 text-red-600'
                : 'border-[#F26522]/20 bg-[#FFF3EB] text-[#F26522]'
            }`}
          >
            {isDanger ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#090909]">{title}</h3>
            {message && <p className="mt-1 text-sm text-[#6B7280]">{message}</p>}
          </div>
        </div>

        {details.length > 0 && (
          <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5 text-sm">
            {details.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-4">
                <span className="text-[#6B7280]">{item.label}</span>
                <span className="font-medium tabular-nums text-[#090909]">{item.value}</span>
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
