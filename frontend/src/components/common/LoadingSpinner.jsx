import { Loader2 } from 'lucide-react';

// Inline or full-screen loading indicator shown during session bootstrap or data fetches.
export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F8F9FA] text-[#6B7280]">
        <Loader2 className="h-8 w-8 animate-spin text-[#F26522]" />
        <p className="text-sm font-medium text-[#090909]">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 py-8 text-[#6B7280]">
      <Loader2 className="h-5 w-5 animate-spin text-[#F26522]" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
