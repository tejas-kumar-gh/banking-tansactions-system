// Base elevated white card container with consistent border and optional hover styling.
export default function GlassCard({ children, className = '', hover = false, padding = 'p-6' }) {
  return (
    <div
      className={`rounded-xl border border-[#E5E7EB] bg-white shadow-xs ${padding} ${
        hover
          ? 'transition-all duration-150 hover:border-[#D1D5DB] hover:shadow-sm'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
