export default function GlassCard({ children, className = '', hover = false, padding = 'p-6' }) {
  return (
    <div
      className={`glass-card rounded-2xl ${padding} ${
        hover
          ? 'transition-all duration-200 hover:border-white/25 hover:bg-white/[0.10] hover:shadow-[0_12px_36px_rgba(59,130,246,0.12)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
