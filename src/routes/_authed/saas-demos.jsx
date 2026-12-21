import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck2, Plus, Users } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import NuevoLeadDialog from "@/components/saas/NuevoLeadDialog";
import { asegurarLeadsSaaS } from "@/lib/saasData";
import { money } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/saas-demos")({ component: SaasDemos });

function SaasDemos() {
  const [leads, setLeads] = useState([]);
  const [nuevoOpen, setNuevoOpen] = useState(false);

  const cargar = () => asegurarLeadsSaaS().then(setLeads);
  useEffect(() => {
    cargar();
  }, []);

  const demos = leads.filter((l) => l.fecha_demo).sort((a, b) => a.fecha_demo.localeCompare(b.fecha_demo));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Captación y Agenda Comercial"
        title="Leads Médicos & Demos"
        description="Directorio de especialistas interesados y calendario de demostraciones R1."
      >
        <Button onClick={() => setNuevoOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Nuevo Lead Médico
        </Button>
      </PageHeader>

      <section className="surface p-5">
        <h2 className="mb-3 flex items-center gap-2 text-[14px] font-semibold">
          <CalendarCheck2 className="h-4 w-4 text-amber-600" /> Demos / R1 Agendadas ({demos.length})
        </h2>
        {demos.length === 0 ? (
          <p className="text-[12px] text-muted-foreground">Sin demos agendadas por ahora.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {demos.map((d) => (
              <div key={d.id} className="rounded-xl border border-border p-3.5">
                <p className="text-[11px] font-semibold text-amber-700">{d.fecha_demo} · {d.hora_demo || "Por definir"}</p>
                <p className="mt-1 text-[13.5px] font-semibold">{d.nombre}</p>
                <p className="text-[11.5px] text-muted-foreground">{d.especialidad} · {d.consultorio}</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold">{d.etapa}</span>
                  <Link to="/saas-bandeja" className="font-semibold text-primary hover:underline">Abrir chat</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface overflow-x-auto">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Users className="h-4 w-4 text-amber-600" />
          <h2 className="text-[14px] font-semibold">Directorio de Leads Médicos ({leads.length})</h2>
        </div>
        <table className="w-full min-w-[740px] text-left">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
              <th className="px-4 py-2.5">Médico</th>
              <th className="px-4 py-2.5">Especialidad / Ciudad</th>
              <th className="px-4 py-2.5">Origen</th>
              <th className="px-4 py-2.5">Etapa</th>
              <th className="px-4 py-2.5 text-right">MRR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {leads.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3">
                  <p className="text-[13px] font-semibold">{l.nombre}</p>
                  <p className="text-[11px] text-muted-foreground">{l.consultorio} · {l.telefono}</p>
                </td>
                <td className="px-4 py-3 text-[12px]">{l.especialidad} · {l.ciudad}</td>
                <td className="px-4 py-3 text-[12px]">{l.origen}</td>
                <td className="px-4 py-3 text-[12px]">{l.etapa}</td>
                <td className="px-4 py-3 text-right font-semibold text-amber-700">${money(l.mrr_estimado)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <NuevoLeadDialog open={nuevoOpen} onOpenChange={setNuevoOpen} onSaved={cargar} />
    </div>
  );
}
