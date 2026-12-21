import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Columns3, Plus, Rows3, Receipt } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import TratamientoForm from "@/components/tratamientos/TratamientoForm";
import { Button, Select } from "@/components/forms/FormField";
import { ETAPAS_TRATAMIENTO, fmtFecha, money } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/tratamientos")({ component: Tratamientos });

const ETAPA_STYLE = {
  Cotizado: "bg-secondary text-foreground/70",
  "En Evaluación": "bg-gold-soft text-[hsl(var(--gold))]",
  Aprobado: "bg-primary/10 text-primary",
  "En Ejecución": "bg-[hsl(var(--gold))]/15 text-[hsl(var(--gold))]",
  Finalizado: "bg-primary text-primary-foreground",
  Rechazado: "bg-destructive/10 text-destructive",
};

function Tratamientos() {
  const [items, setItems] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [vista, setVista] = useState("kanban");
  const [formOpen, setFormOpen] = useState(false);
  const [editar, setEditar] = useState(null);

  const cargar = async () => {
    const f = await filtroCentro();
    const page = await base44.entities.Tratamiento.filter(f, { sort: "-created_date", limit: 200 });
    setItems(page?.items || []);
  };

  useEffect(() => {
    cargar();
    Promise.all([
      catalogo.pacientes(),
      catalogo.medicos(),
      catalogo.especialidades(),
    ]).then(([p, m, e]) => {
      setPacientes(p);
      setMedicos(m);
      setEspecialidades(e);
    });
  }, []);

  const totales = useMemo(() => {
    const total = items.reduce((a, t) => a + Number(t.monto_total || 0), 0);
    const abonado = items.reduce((a, t) => a + Number(t.monto_abonado || 0), 0);
    return { total, abonado, saldo: total - abonado };
  }, [items]);

  const moverEtapa = async (t, etapa) => {
    await base44.entities.Tratamiento.update(t.id, { etapa });
    setItems((prev) => prev.map((x) => (x.id === t.id ? { ...x, etapa } : x)));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Pipeline clínico"
        title="Tratamientos y presupuestos"
        description="Cotizaciones, abonos y saldo pendiente calculado automáticamente."
      >
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          <button
            onClick={() => setVista("kanban")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-semibold ${vista === "kanban" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            <Columns3 className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            onClick={() => setVista("tabla")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-semibold ${vista === "tabla" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            <Rows3 className="h-3.5 w-3.5" /> Tabla
          </button>
        </div>
        <Button onClick={() => { setEditar(null); setFormOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nuevo presupuesto
        </Button>
      </PageHeader>

      <div className="mb-4 grid grid-cols-3 gap-3">
        {[
          { label: "Total cotizado", value: totales.total },
          { label: "Abonado", value: totales.abonado },
          { label: "Saldo pendiente", value: totales.saldo },
        ].map((k) => (
          <div key={k.label} className="surface p-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{k.label}</p>
            <p className="mt-1 font-display text-xl font-semibold text-primary">${money(k.value)}</p>
          </div>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <Receipt className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin presupuestos registrados</p>
          <Button variant="outline" onClick={() => setFormOpen(true)}>Crear el primero</Button>
        </div>
      ) : vista === "kanban" ? (
        <div className="grid gap-3 overflow-x-auto md:grid-cols-3 xl:grid-cols-6">
          {ETAPAS_TRATAMIENTO.map((etapa) => {
            const lista = items.filter((t) => t.etapa === etapa);
            return (
              <div key={etapa} className="rounded-2xl border border-border bg-secondary/30 p-2.5">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-foreground/70">{etapa}</p>
                  <span className="rounded-full bg-card px-1.5 text-[10px] font-semibold text-muted-foreground">{lista.length}</span>
                </div>
                <div className="space-y-2">
                  {lista.map((t) => (
                    <div key={t.id} className="rounded-xl border border-border bg-card p-2.5 shadow-sm">
                      <p className="text-[12px] font-semibold leading-snug">{t.paciente_nombre}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{t.descripcion_tratamiento}</p>
                      <p className="mt-1.5 font-mono text-[11px] font-semibold text-primary">${money(t.monto_total)}</p>
                      <p className="text-[10px] text-muted-foreground">Saldo ${money((t.monto_total || 0) - (t.monto_abonado || 0))}</p>
                      <div className="mt-2 flex gap-1">
                        <Select
                          className="h-7 px-1 py-0 text-[10px]"
                          value={t.etapa}
                          onChange={(e) => moverEtapa(t, e.target.value)}
                        >
                          {ETAPAS_TRATAMIENTO.map((e) => <option key={e}>{e}</option>)}
                        </Select>
                        <button
                          onClick={() => { setEditar(t); setFormOpen(true); }}
                          className="shrink-0 rounded-md border border-border px-1.5 text-[10px] font-semibold hover:bg-secondary"
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="hidden grid-cols-[1.2fr_1.6fr_110px_110px_110px_120px_70px] gap-3 border-b border-border bg-secondary/40 px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground lg:grid">
            <span>Paciente</span><span>Tratamiento</span><span>Total</span><span>Abonado</span><span>Saldo</span><span>Etapa</span><span />
          </div>
          <ul className="divide-y divide-border/70">
            {items.map((t) => (
              <li key={t.id} className="grid gap-1.5 px-4 py-3 text-[12px] lg:grid-cols-[1.2fr_1.6fr_110px_110px_110px_120px_70px] lg:items-center lg:gap-3">
                <span className="text-[13px] font-semibold">{t.paciente_nombre}</span>
                <span className="min-w-0 text-muted-foreground">
                  <span className="block truncate">{t.descripcion_tratamiento}</span>
                  <span className="text-[10.5px]">{t.especialidad} · {fmtFecha(t.fecha_inicio)}</span>
                </span>
                <span className="font-mono">${money(t.monto_total)}</span>
                <span className="font-mono text-muted-foreground">${money(t.monto_abonado)}</span>
                <span className="font-mono font-semibold text-primary">${money((t.monto_total || 0) - (t.monto_abonado || 0))}</span>
                <span className={`w-fit rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${ETAPA_STYLE[t.etapa]}`}>{t.etapa}</span>
                <button
                  onClick={() => { setEditar(t); setFormOpen(true); }}
                  className="w-fit rounded-md border border-border px-2 py-1 text-[10.5px] font-semibold hover:bg-secondary"
                >
                  Editar
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <TratamientoForm
        open={formOpen}
        onOpenChange={setFormOpen}
        tratamiento={editar}
        pacientes={pacientes}
        medicos={medicos}
        especialidades={especialidades}
        onSaved={cargar}
      />
    </div>
  );
}