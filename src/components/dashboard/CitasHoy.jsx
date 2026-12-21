import { AlertTriangle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const ESTADO = {
  Confirmada: "bg-secondary text-primary",
  Programada: "bg-gold-soft text-[hsl(var(--gold))]",
};

export default function CitasHoy({ data }) {
  return (
    <div className="surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[14px] font-semibold">Agenda de hoy</h2>
        <span className="text-[11px] text-muted-foreground">{data.length} citas</span>
      </div>
      <ul className="divide-y divide-border/70">
        {data.map((c) => (
          <li key={c.hora + c.paciente} className="flex items-center gap-3 py-3">
            <span className="flex w-12 shrink-0 items-center gap-1 font-mono text-[12px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              {c.hora}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold">
                {c.paciente}
                {c.alerta && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" />}
              </p>
              <p className="truncate text-[11.5px] text-muted-foreground">
                {c.especialidad} · {c.medico}
              </p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold", ESTADO[c.estado])}>
              {c.estado}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}