import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0B1220] text-[#94A3B8]">
        <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
        <p className="text-sm font-medium">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 py-8 text-[#94A3B8]">
      <Loader2 className="h-5 w-5 animate-spin text-[#3B82F6]" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
