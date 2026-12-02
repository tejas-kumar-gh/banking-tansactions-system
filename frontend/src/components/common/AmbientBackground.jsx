export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0B1220]"
    >
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#3B82F6]/20 blur-[120px]" />
      <div className="absolute right-[-6rem] top-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/14 blur-[120px]" />
      <div className="absolute bottom-[-8rem] left-1/3 h-96 w-96 rounded-full bg-[#8B5CF6]/18 blur-[130px]" />
    </div>
  );
}
