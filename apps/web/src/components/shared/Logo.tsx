export function Logo() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
        <img
          src="/logo.png"
          alt="SarvaVaidya"
          className="h-6 w-6 object-contain"
        />
      </div>
      <div className="flex flex-col">
        <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
          SarvaVaidya
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Smart EMR
        </span>
      </div>
    </div>
  );
}
