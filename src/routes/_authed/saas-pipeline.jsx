import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Kanban, List, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Button, Select, TextInput } from "@/components/forms/FormField";
import LeadCard from "@/components/saas/LeadCard";
import NuevoLeadDialog from "@/components/saas/NuevoLeadDialog";
import { asegurarLeadsSaaS, COLUMNAS_PIPELINE, EMBUDOS, ORIGENES_LEAD } from "@/lib/saasData";
import { money } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/saas-pipeline")({ component: SaasPipeline });

function SaasPipeline() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [embudo, setEmbudo] = useState("todos");
  const [origen, setOrigen] = useState("");
  const [orden, setOrden] = useState("mrr_desc");
  const [q, setQ] = useState("");
  const [vista, setVista] = useState("kanban");
  const [nuevoOpen, setNuevoOpen] = useState(false);

  const cargar = async () => {
    setCargando(true);
    const items = await asegurarLeadsSaaS();
    setLeads(items);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const txt = q.trim().toLowerCase();
    const list = leads.filter(
      (l) =>
        (embudo === "todos" || l.embudo === embudo) &&
        (!origen || l.origen === origen) &&
        (!txt ||
          [l.nombre, l.especialidad, l.consultorio, l.ciudad].some((v) =>
            String(v || "").toLowerCase().includes(txt)
          ))
    );
    return [...list].sort((a, b) => {
      if (orden === "mrr_desc") return Number(b.mrr_estimado || 0) - Number(a.mrr_estimado || 0);
      if (orden === "demo_asc") return String(a.fecha_demo || "9999").localeCompare(String(b.fecha_demo || "9999"));
      return String(b.created_date || "").localeCompare(String(a.created_date || ""));
    });
  }, [leads, embudo, origen, orden, q]);

  const cambiarEtapa = async (lead, nuevaEtapa) => {
    await base44.entities.LeadMedico.update(lead.id, { etapa: nuevaEtapa });
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, etapa: nuevaEtapa } : l)));
    toast.success(`${lead.nombre} movido a "${nuevaEtapa}".`);
  };

  const abrirBandeja = () => navigate({ to: "/saas-bandeja" });
  const mrrTotal = filtrados.reduce((acc, l) => acc + Number(l.mrr_estimado || 0), 0);

  return (
    <div>
      <PageHeader
        eyebrow="CRM Comercial SaaS · MedicApp"
        title="Pipeline de Ventas Médico"
        description={`${filtrados.length} oportunidades · MRR potencial $${money(mrrTotal)}/mes`}
      >
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          <button
            onClick={() => setVista("kanban")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-semibold",
              vista === "kanban" ? "bg-amber-500/15 text-amber-800" : "text-muted-foreground"
            )}
          >
            <Kanban className="h-3.5 w-3.5" /> Tablero
          </button>
          <button
            onClick={() => setVista("lista")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-semibold",
              vista === "lista" ? "bg-amber-500/15 text-amber-800" : "text-muted-foreground"
            )}
          >
            <List className="h-3.5 w-3.5" /> Lista
          </button>
        </div>
        <Button onClick={() => setNuevoOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Nuevo Lead
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select className="w-[210px]" value={embudo} onChange={(e) => setEmbudo(e.target.value)}>
          <option value="todos">Todos los embudos</option>
          {EMBUDOS.map((em) => <option key={em.id} value={em.id}>{em.nombre}</option>)}
        </Select>
        <Select className="w-[150px]" value={origen} onChange={(e) => setOrigen(e.target.value)}>
          <option value="">Todos los orígenes</option>
          {ORIGENES_LEAD.map((o) => <option key={o}>{o}</option>)}
        </Select>
        <Select className="w-[175px]" value={orden} onChange={(e) => setOrden(e.target.value)}>
          <option value="mrr_desc">Mayor MRR primero</option>
          <option value="demo_asc">Próxima Demo / R1</option>
          <option value="reciente">Más recientes</option>
        </Select>
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <TextInput
            className="pl-9"
            placeholder="Buscar médico, especialidad o ciudad…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {cargando ? (
        <div className="h-64 animate-pulse rounded-2xl bg-secondary/60" />
      ) : vista === "kanban" ? (
        <div className="grid gap-3 overflow-x-auto pb-4 lg:grid-cols-5">
          {COLUMNAS_PIPELINE.map((col) => {
            const itemsCol = filtrados.filter((l) => l.etapa === col);
            const mrrCol = itemsCol.reduce((a, l) => a + Number(l.mrr_estimado || 0), 0);
            return (
              <div key={col} className="min-w-[250px] rounded-2xl border border-border bg-secondary/35 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-[12.5px] font-semibold text-foreground">{col}</p>
                    <p className="text-[11px] text-muted-foreground">${money(mrrCol)}/mes</p>
                  </div>
                  <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    {itemsCol.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {itemsCol.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border py-8 text-center text-[11px] text-muted-foreground">
                      Sin oportunidades
                    </p>
                  ) : (
                    itemsCol.map((lead) => (
                      <LeadCard
                        key={lead.id}
                        lead={lead}
                        onChangeEtapa={cambiarEtapa}
                        onOpenBandeja={abrirBandeja}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-2.5">Médico / Consultorio</th>
                <th className="px-4 py-2.5">Origen</th>
                <th className="px-4 py-2.5">Etapa</th>
                <th className="px-4 py-2.5">Demo / R1</th>
                <th className="px-4 py-2.5 text-right">MRR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtrados.map((l) => (
                <tr key={l.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3">
                    <p className="text-[13px] font-semibold">{l.nombre}</p>
                    <p className="text-[11px] text-muted-foreground">{l.especialidad} · {l.consultorio} · {l.ciudad}</p>
                  </td>
                  <td className="px-4 py-3 text-[12px]">{l.origen}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={l.etapa}
                      onChange={(e) => cambiarEtapa(l, e.target.value)}
                      className="h-8 w-[170px] py-0 text-[11.5px]"
                    >
                      {COLUMNAS_PIPELINE.map((col) => <option key={col}>{col}</option>)}
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-[12px]">{l.fecha_demo || "Sin agendar"}</td>
                  <td className="px-4 py-3 text-right font-heading text-[13.5px] font-semibold text-amber-700">
                    ${money(l.mrr_estimado)}/m
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NuevoLeadDialog
        open={nuevoOpen}
        onOpenChange={setNuevoOpen}
        embudoDefault={embudo === "todos" ? EMBUDOS[0].id : embudo}
        onSaved={cargar}
      />
    </div>
  );
}
