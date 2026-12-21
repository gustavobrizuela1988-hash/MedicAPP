import { useState } from "react";
import { CalendarClock, MessageCircle, PhoneCall, Wallet } from "lucide-react";
import ContactoDialog from "@/components/seguimiento/ContactoDialog";
import { fmtFecha, waLink } from "@/lib/clinica";
import { cn } from "@/lib/utils";

const ICONOS = { "No asistió": PhoneCall, "Control pendiente": CalendarClock, "Presupuesto sin cerrar": Wallet };

const RESULTADO_CLS = {
  "Sin contactar": "bg-muted text-muted-foreground",
  Contactado: "bg-sky-500/12 text-sky-700",
  Reprogramado: "bg-emerald-500/12 text-emerald-700",
  "No desea continuar": "bg-destructive/10 text-destructive",
  "Sin respuesta": "bg-amber-500/15 text-amber-700",
};

export default function SeguimientoCard({ item, seguimiento, onSaved }) {
  const [abierto, setAbierto] = useState(false);
  const Icono = ICONOS[item.tipo] || PhoneCall;
  const mensaje = `Hola ${String(item.paciente_nombre || "").split(" ")[0]}, le escribimos del centro médico para coordinar su ${item.tipo.toLowerCase()}. ¿Podemos ayudarle a reprogramar?`;
  const link = waLink(item.telefono, mensaje);

  return (
    <article className="surface flex h-full flex-col p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 rounded-lg bg-secondary p-1.5 text-primary">
            <Icono className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{item.paciente_nombre}</p>
            <p className="truncate text-[11px] text-muted-foreground">{item.detalle}</p>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
              {item.referencia ? fmtFecha(item.referencia) : "Sin fecha"} · {item.telefono || "Sin teléfono"}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
            RESULTADO_CLS[seguimiento?.resultado] || RESULTADO_CLS["Sin contactar"]
          )}
        >
          {seguimiento?.resultado || "Sin contactar"}
        </span>
      </div>

      {seguimiento?.nota && (
        <p className="mt-2 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[11px] leading-snug text-foreground/80">
          {seguimiento.nota}
        </p>
      )}
      {seguimiento?.proxima_accion && (
        <p className="mt-1.5 text-[10.5px] font-semibold text-primary">
          Próxima acción: {fmtFecha(seguimiento.proxima_accion)}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-1.5 pt-2.5">
        <a
          href={link || undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => { if (!link) e.preventDefault(); }}
          className={cn(
            "inline-flex items-center gap-1 rounded-md bg-emerald-600/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600/20",
            !link && "pointer-events-none opacity-40"
          )}
        >
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
        </a>
        <button
          onClick={() => setAbierto(true)}
          className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-primary/10"
        >
          <PhoneCall className="h-3.5 w-3.5" /> Registrar contacto
        </button>
      </div>

      <ContactoDialog
        open={abierto}
        onOpenChange={setAbierto}
        item={item}
        seguimiento={seguimiento}
        onSaved={onSaved}
      />
    </article>
  );
}