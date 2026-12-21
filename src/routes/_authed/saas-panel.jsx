import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, CalendarCheck2, DollarSign, Kanban, MessageSquare, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { asegurarLeadsSaaS, COLUMNAS_PIPELINE } from "@/lib/saasData";
import { money } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/saas-panel")({ component: SaasPanel });

function SaasPanel() {
  const [leads, setLeads] = useState([]);
  const [centros, setCentros] = useState([]);

  useEffect(() => {
    asegurarLeadsSaaS().then(setLeads);
    base44.entities.Centro.list({ limit: 200 }).then((p) => setCentros(p?.items || [])).catch(() => {});
  }, []);

  const mrrActivo = centros
    .filter((c) => c.estado !== "Suspendido")
    .reduce((a, c) => a + Number(c.mensualidad || 59), 0);
  const mrrPipeline = leads.reduce((a, l) => a + Number(l.mrr_estimado || 0), 0);
  const demosHoy = leads.filter((l) => l.fecha_demo === new Date().toISOString().slice(0, 10)).length;
  const noLeidos = leads.filter((l) => l.no_leido).length;

  return (
    <div>
      <PageHeader
        eyebrow="Consola Ejecutiva SaaS · MedicApp"
        title="Panel SaaS"
        description="Métricas de captación de especialistas, MRR activo, demos agendadas y embudo comercial."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "MRR Clínicas Activas", valor: `$${money(mrrActivo)}`, hint: `${centros.length} clínica(s) en plataforma`, icon: DollarSign },
          { label: "Pipeline Potencial", valor: `$${money(mrrPipeline)}`, hint: `${leads.length} leads médicos`, icon: Kanban },
          { label: "Demos para hoy", valor: demosHoy, hint: "Agenda comercial", icon: CalendarCheck2 },
          { label: "Chats sin leer", valor: noLeidos, hint: "Bandeja WhatsApp / CRM", icon: MessageSquare },
        ].map((k) => (
          <div key={k.label} className="surface p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">{k.label}</p>
              <k.icon className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1 font-heading text-2xl font-semibold">{k.valor}</p>
            <p className="text-[11px] text-muted-foreground">{k.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Resumen del embudo de ventas</h2>
            <Link to="/saas-pipeline" className="inline-flex items-center gap-1 text-[12px] font-semibold text-amber-700 hover:underline">
              Abrir Kanban <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {COLUMNAS_PIPELINE.map((col) => {
              const items = leads.filter((l) => l.etapa === col);
              const pct = leads.length ? Math.round((items.length / leads.length) * 100) : 0;
              return (
                <div key={col}>
                  <div className="flex justify-between text-[12px]">
                    <span className="font-medium">{col}</span>
                    <span className="text-muted-foreground">{items.length} ({pct}%)</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface p-5 space-y-3">
          <h2 className="text-[14px] font-semibold">Accesos rápidos de operación</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { to: "/saas-bandeja", titulo: "Bandeja Comercial", desc: "Responder leads y convertir clínicas", icon: MessageSquare },
              { to: "/saas-pipeline", titulo: "Pipeline Kanban", desc: "Mover oportunidades de venta", icon: Kanban },
              { to: "/plataforma", titulo: "Clínicas Activas", desc: "Administrar clientes y módulos", icon: Building2 },
              { to: "/saas-demos", titulo: "Leads y Demos", desc: "Calendario de R1 y captación", icon: Users },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="rounded-xl border border-border p-3 transition-colors hover:border-amber-500/50 hover:bg-amber-500/5">
                <a.icon className="h-4 w-4 text-amber-600" />
                <p className="mt-1.5 text-[13px] font-semibold">{a.titulo}</p>
                <p className="text-[11px] text-muted-foreground">{a.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
