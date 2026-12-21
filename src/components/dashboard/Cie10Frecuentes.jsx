export default function Cie10Frecuentes({ data }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  if (!data || data.length === 0) {
    return (
      <div className="surface p-5">
        <h2 className="mb-4 text-[14px] font-semibold">Diagnósticos CIE-10 frecuentes</h2>
        <p className="py-6 text-center text-[12px] text-muted-foreground">Sin diagnósticos registrados aún.</p>
      </div>
    );
  }
  return (
    <div className="surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[14px] font-semibold">Diagnósticos CIE-10 frecuentes</h2>
        <span className="text-[11px] text-muted-foreground">Top 5</span>
      </div>
      <ul className="space-y-3.5">
        {data.map((d, i) => (
          <li key={`${d.descripcion}-${i}`}>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-[12.5px]">
              <span className="flex min-w-0 items-center gap-2">
                {d.codigo ? (
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                    {d.codigo}
                  </span>
                ) : null}
                <span className="truncate text-foreground/80">{d.descripcion}</span>
              </span>
              <span className="shrink-0 font-semibold text-foreground">{d.total}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-[hsl(var(--gold))]"
                style={{ width: `${(d.total / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}