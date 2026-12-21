import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HeartPulse, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { catalogo, datosConCache, invalidarCatalogo } from "@/lib/catalogo";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import SeguimientoCard from "@/components/seguimiento/SeguimientoCard";
import { toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/seguimiento")({ component: Seguimiento });

const FILTROS = [
  { id: "todos", label: "Todo" },
  { id: "no-show", label: "No asistió" },
  { id: "controles", label: "Controles pendientes" },
  { id: "presupuestos", label: "Presupuestos sin cerrar" },
];

function Seguimiento() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState("todos");

  const cargar = () => {
    setCargando(true);
    const hoy = toISODate(new Date());
    datosConCache("seguimiento:recuperacion", async () => {
      const f = await filtroCentro();
      const [noShow, controles, presupuestos, seguimientos, pacientes] = await Promise.all([
        base44.entities.Recordatorio.filter({ ...f, estado: "No asistió" }, { sort: "-fecha_cita", limit: 100 }),
        base44.entities.Cita.filter(
          { ...f, tipo_atencion: "Control", estado_cita: { $in: ["Programada", "Confirmada"] }, fecha_cita: { $lte: hoy } },
          { sort: "-fecha_cita", limit: 100 }
        ),
        base44.entities.Tratamiento.filter(
          { ...f, etapa: { $in: ["Cotizado", "En Evaluación"] } },
          { sort: "-created_date", limit: 100 }
        ),
        base44.entities.Seguimiento.filter(f, { sort: "-created_date", limit: 200 }),
        catalogo.pacientes(),
      ]);
      return {
        noShow: noShow?.items || [],
        controles: controles?.items || [],
        presupuestos: presupuestos?.items || [],
        seguimientos: seguimientos?.items || [],
        pacientes,
      };
    })
      .then((d) => setDatos(d))
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    cargar();
  }, []);

  const items = useMemo(() => {
    if (!datos) return [];
    const telefonoDe = (id) => datos.pacientes.find((p) => p.id === id)?.telefono || "";
    const noShow = datos.noShow.map((r) => ({
      key: `noshow-${r.id}`,
      tipo: "No asistió",
      paciente_id: r.paciente_id,
      paciente_nombre: r.paciente_nombre,
      telefono: r.telefono || telefonoDe(r.paciente_id),
      cita_id: r.cita_id,
      referencia: r.fecha_cita,
      detalle: `${r.especialidad || "Consulta"} · ${r.medico_nombre || "sin médico"}`,
    }));
    const controles = datos.controles.map((c) => ({
      key: `control-${c.id}`,
      tipo: "Control pendiente",
      paciente_id: c.paciente_id,
      paciente_nombre: c.paciente_nombre,
      telefono: c.paciente_telefono || telefonoDe(c.paciente_id),
      cita_id: c.id,
      referencia: c.fecha_cita,
      detalle: `${c.especialidad || "Control"} · ${c.medico_nombre || "sin médico"}`,
    }));
    const presupuestos = datos.presupuestos.map((t) => ({
      key: `presu-${t.id}`,
      tipo: "Presupuesto sin cerrar",
      paciente_id: t.paciente_id,
      paciente_nombre: t.paciente_nombre,
      telefono: telefonoDe(t.paciente_id),
      tratamiento_id: t.id,
      referencia: t.fecha_inicio,
      detalle: `${t.etapa} · ${t.descripcion_tratamiento || "Presupuesto"}`,
    }));
    return [...noShow, ...controles, ...presupuestos];
  }, [datos]);

  const seguimientos = useMemo(() => {
    const mapa = new Map();
    (datos?.seguimientos || []).forEach((s) => {
      const clave = s.cita_id ? `cita:${s.cita_id}` : s.tratamiento_id ? `trat:${s.tratamiento_id}` : null;
      if (clave && !mapa.has(clave)) mapa.set(clave, s);
    });
    return mapa;
  }, [datos]);

  const claveDe = (item) => (item.cita_id ? `cita:${item.cita_id}` : `trat:${item.tratamiento_id}`);

  const grupos = {
    "no-show": items.filter((i) => i.tipo === "No asistió"),
    controles: items.filter((i) => i.tipo === "Control pendiente"),
    presupuestos: items.filter((i) => i.tipo === "Presupuesto sin cerrar"),
  };
  const visibles = filtro === "todos" ? items : grupos[filtro] || [];

  const guardado = (registro) => {
    setDatos((d) => {
      if (!d) return d;
      const otros = d.seguimientos.filter((s) => s.id !== registro.id);
      return { ...d, seguimientos: [registro, ...otros] };
    });
    invalidarCatalogo();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Retención de pacientes"
        title="Seguimiento y recuperación"
        description="Inasistencias por contactar, controles vencidos y presupuestos sin cerrar, con el resultado de cada contacto registrado."
      >
        <Button variant="outline" onClick={cargar} disabled={cargando}>
          <RefreshCw className="h-3.5 w-3.5" /> Actualizar
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTROS.map((f) => {
          const total = f.id === "todos" ? items.length : (grupos[f.id] || []).length;
          return (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                filtro === f.id ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70 hover:bg-secondary/70"
              )}
            >
              {f.label}
              <span className={cn("rounded-full px-1.5 text-[10.5px]", filtro === f.id ? "bg-primary-foreground/20" : "bg-card")}>
                {total}
              </span>
            </button>
          );
        })}
      </div>

      {cargando && !datos ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-secondary/60" />)}
        </div>
      ) : visibles.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <HeartPulse className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin pacientes pendientes en esta lista</p>
          <p className="max-w-sm text-[12px] text-muted-foreground">
            Cuando registre una inasistencia o quede un control o presupuesto abierto, aparecerá aquí para recuperarlo.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibles.map((item) => (
            <SeguimientoCard
              key={item.key}
              item={item}
              seguimiento={seguimientos.get(claveDe(item))}
              onSaved={guardado}
            />
          ))}
        </div>
      )}
    </div>
  );
}