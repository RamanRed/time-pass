export function Logo() {
  return (
    <div className="flex items-center gap-3 border-b px-6 py-5">
      <img src="/logo.png" alt="SarvaVaidya" className="h-12 w-12 rounded-lg object-contain" />
      <span className="text-lg font-semibold text-foreground">SarvaVaidya</span>
    </div>
  );
}
