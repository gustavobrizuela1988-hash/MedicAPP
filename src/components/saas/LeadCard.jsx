import { Calendar, CheckSquare, MapPin, MessageCircle, Phone, StickyNote } from "lucide-react";
import { Select } from "@/components/forms/FormField";
import { COLUMNAS_PIPELINE } from "@/lib/saasData";
import { money } from "@/lib/clinica";
import { cn } from "@/lib/utils";

const ORIGEN_CLS = {
  "Meta Ads": "bg-sky-500/12 text-sky-700",
  Referido: "bg-emerald-500/12 text-emerald-700",
  Web: "bg-amber-500/15 text-amber-800",
};

export default function LeadCard({ lead, onChangeEtapa, onOpenBandeja }) {
  const act = lead.actividades || {};
  return (
    <div className="surface group space-y-2.5 p-3.5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onOpenBandeja?.(lead)}
            className="block truncate text-left text-[13.5px] font-semibold text-foreground hover:text-amber-700"
          >
            {lead.nombre}
          </button>
          <p className="truncate text-[11.5px] text-muted-foreground">
            {lead.especialidad} · {lead.consultorio}
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 font-heading text-[12px] font-bold text-amber-800">
          ${money(lead.mrr_estimado)}/m
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span className={cn("rounded-full px-2 py-0.5 font-semibold", ORIGEN_CLS[lead.origen] || "bg-secondary text-foreground")}>
          {lead.origen}
        </span>
        {lead.ciudad && (
          <span className="inline-flex items-center gap-0.5 text-muted-foreground">
            <MapPin className="h-3 w-3" /> {lead.ciudad}
          </span>
        )}
      </div>

      {lead.fecha_demo && (
        <div className="flex items-center gap-1.5 rounded-lg bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-foreground">
          <Calendar className="h-3 w-3 text-amber-600" />
          Demo/R1: {lead.fecha_demo} {lead.hora_demo ? `· ${lead.hora_demo}` : ""}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border/70 pt-2">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-0.5" title="WhatsApp">
            <MessageCircle className="h-3 w-3 text-emerald-600" /> {act.whatsapp || 0}
          </span>
          <span className="inline-flex items-center gap-0.5" title="Llamadas">
            <Phone className="h-3 w-3 text-sky-600" /> {act.llamada || 0}
          </span>
          <span className="inline-flex items-center gap-0.5" title="Notas">
            <StickyNote className="h-3 w-3 text-amber-600" /> {act.nota || 0}
          </span>
          <span className="inline-flex items-center gap-0.5" title="Tareas">
            <CheckSquare className="h-3 w-3 text-primary" /> {act.tarea || 0}
          </span>
        </div>

        <Select
          value={lead.etapa}
          onChange={(e) => onChangeEtapa?.(lead, e.target.value)}
          className="h-7 w-[135px] py-0 text-[10.5px]"
        >
          {COLUMNAS_PIPELINE.map((col) => (
            <option key={col} value={col}>{col}</option>
          ))}
        </Select>
      </div>
    </div>
  );
}
