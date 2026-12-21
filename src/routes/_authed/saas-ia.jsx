import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authed/saas-ia")({ component: SaasIA });

const REGLAS_INICIALES = [
  {
    id: "ia1",
    nombre: "Calificador IA para Pediatras (Meta Ads)",
    desc: "Responde en <30s por WhatsApp preguntando número de consultorios, volumen de pacientes y si manejan esquema de vacunas.",
    activa: true,
    disparos: 142,
  },
  {
    id: "ia2",
    nombre: "Recordatorio automático de Demo / R1 (2h antes)",
    desc: "Envía mensaje de confirmación con enlace de videollamada al especialista agendado.",
    activa: true,
    disparos: 38,
  },
  {
    id: "ia3",
    nombre: "Seguimiento de Propuesta Enviada (48h)",
    desc: "Reactiva leads que recibieron cotización de Clínica Integral o Hospital/Red sin respuesta.",
    activa: false,
    disparos: 19,
  },
];

function SaasIA() {
  const [reglas, setReglas] = useState(REGLAS_INICIALES);

  const toggle = (id) => {
    setReglas((prev) =>
      prev.map((r) => (r.id === id ? { ...r, activa: !r.activa } : r))
    );
    toast.success("Estado de automatización actualizado.");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Motor Comercial Inteligente"
        title="IA & Automatizaciones"
        description="Flujos automáticos de calificación de leads médicos, recordatorios de demo y seguimiento post-propuesta."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {reglas.map((r) => (
          <div key={r.id} className="surface flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/15 text-amber-700">
                  {r.id === "ia1" ? <Bot className="h-4 w-4" /> : r.id === "ia2" ? <Zap className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                </span>
                <Switch checked={r.activa} onCheckedChange={() => toggle(r.id)} />
              </div>
              <h3 className="mt-3 text-[14px] font-semibold">{r.nombre}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{r.desc}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-[11px]">
              <span className="text-muted-foreground">Ejecuciones: <strong>{r.disparos}</strong></span>
              <span className={r.activa ? "font-semibold text-emerald-700" : "text-muted-foreground"}>
                {r.activa ? "Activa" : "Pausada"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
