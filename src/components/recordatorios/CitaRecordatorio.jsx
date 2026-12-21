import { MessageCircle, Mail, Check, UserCheck, UserX } from "lucide-react";
import { cn } from "@/lib/utils";

const ESTADO_CLS = {
  Pendiente: "bg-amber-500/15 text-amber-700",
  Enviado: "bg-sky-500/12 text-sky-700",
  Confirmado: "bg-emerald-500/12 text-emerald-700",
  "No asistió": "bg-destructive/10 text-destructive",
  Cancelado: "bg-muted text-muted-foreground",
};

export default function CitaRecordatorio({ cita, rec, onAccion, compacto = false }) {
  const estado = rec?.estado || "Pendiente";
  const sinTelefono = !cita.paciente_telefono;
  const sinCorreo = !rec?.correo;

  return (
    <div className={cn("rounded-xl border border-border bg-card p-3", compacto && "p-2.5")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold leading-tight">
            <span className="font-mono text-[11.5px] text-primary">{cita.hora_cita || "--:--"}</span>{" "}
            {cita.paciente_nombre}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {cita.especialidad}{cita.medico_nombre ? ` · ${cita.medico_nombre}` : ""}
            {cita.tipo_atencion ? ` · ${cita.tipo_atencion}` : ""}
          </p>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            {cita.paciente_telefono || "Sin teléfono"} · {rec?.correo || "Sin correo"}
          </p>
        </div>
        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", ESTADO_CLS[estado] || ESTADO_CLS.Pendiente)}>
          {estado}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <button
          onClick={() => onAccion("whatsapp")}
          disabled={sinTelefono}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600/20 disabled:opacity-40"
        >
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
        </button>
        <button
          onClick={() => onAccion("correo")}
          disabled={sinCorreo}
          className="inline-flex items-center gap-1 rounded-md bg-sky-600/10 px-2 py-1 text-[11px] font-semibold text-sky-700 transition-colors hover:bg-sky-600/20 disabled:opacity-40"
        >
          <Mail className="h-3.5 w-3.5" /> Correo
        </button>
        <button
          onClick={() => onAccion("confirmar")}
          className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-primary/10"
        >
          <Check className="h-3.5 w-3.5" /> Confirmó
        </button>
        <button
          onClick={() => onAccion("asistio")}
          className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-primary/10"
        >
          <UserCheck className="h-3.5 w-3.5" /> Asistió
        </button>
        <button
          onClick={() => onAccion("no_asistio")}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-destructive transition-colors hover:bg-destructive/10"
        >
          <UserX className="h-3.5 w-3.5" /> No asistió
        </button>
      </div>
    </div>
  );
}