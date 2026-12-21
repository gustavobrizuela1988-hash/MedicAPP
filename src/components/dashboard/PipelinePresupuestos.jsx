const fmt = (n) => new Intl.NumberFormat("es-VE", { maximumFractionDigits: 0 }).format(n);

export default function PipelinePresupuestos({ data }) {
  const total = data.reduce((acc, d) => acc + d.monto, 0);
  return (
    <div className="surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[14px] font-semibold">Pipeline de presupuestos</h2>
        <span className="font-mono text-[12px] font-semibold text-[hsl(var(--gold))]">${fmt(total)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {data.map((d, i) => (
          <div
            key={d.etapa}
            className="rounded-xl border border-border/70 bg-gradient-to-b from-card to-secondary/40 p-3"
          >
            <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted-foreground">
              {d.etapa}
            </p>
            <p className="mt-2 font-display text-xl font-semibold text-foreground">{d.total}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">${fmt(d.monto)}</p>
            <div className="mt-2 h-1 rounded-full bg-border">
              <div
                className={i >= 2 ? "h-full rounded-full bg-[hsl(var(--gold))]" : "h-full rounded-full bg-primary/50"}
                style={{ width: `${Math.min(100, (d.total / 11) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}