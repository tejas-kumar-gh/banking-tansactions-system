// Renders the fixed neutral page backdrop behind application layouts.
export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#F8F9FA]"
    />
  );
}
