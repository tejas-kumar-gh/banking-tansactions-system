// Animated pulse skeleton rows displayed while async content is loading.
export default function SkeletonLoader({ rows = 3, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-14 w-full animate-pulse rounded-xl border border-[#E5E7EB] bg-gray-100"
        />
      ))}
    </div>
  );
}
