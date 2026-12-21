import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, DollarSign, Stethoscope, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import { Select } from "@/components/forms/FormField";
import { money, toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/reportes")({ component: Reportes });

const PERIODOS = [
  { id: "hoy", label: "Hoy" },
  { id: "semana", label: "Esta semana" },
  { id: "mes", label: "Este mes" },
  { id: "anio", label: "Este año" },
];

function rango(periodo) {
  const hoy = new Date();
  const fin = new Date(hoy);
  let inicio = new Date(hoy);
  if (periodo === "semana") inicio.setDate(hoy.getDate() - 6);
  if (periodo === "mes") inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  if (periodo === "anio") inicio = new Date(hoy.getFullYear(), 0, 1);
  return { inicio: toISODate(inicio), fin: toISODate(fin) };
}

function Barras({ filas, etiqueta, dinero = false }) {
  const max = Math.max(1, ...filas.map((f) => f.count || 0));
  if (filas.length === 0) {
    return <p className="rounded-lg bg-secondary/50 px-3 py-3 text-[11.5px] text-muted-foreground">Sin datos en el período.</p>;
  }
  return (
    <ul className="space-y-2">
      {filas.map((f, i) => (
        <li key={`${f[etiqueta]}-${i}`}>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="truncate text-[12px] font-medium">{f[etiqueta] || "Sin dato"}</span>
            <span className="shrink-0 text-[11.5px] font-semibold text-muted-foreground">
              {f.count || 0}
              {dinero ? <span className="ml-1 text-primary">${money(f.monto)}</span> : null}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(4, ((f.count || 0) / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Reportes() {
  const [periodo, setPeriodo] = useState("mes");
  const [cargando, setCargando] = useState(true);
  const [consultas, setConsultas] = useState([]);
  const [citas, setCitas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [tratamientos, setTratamientos] = useState([]);

  const { inicio, fin } = rango(periodo);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    (async () => {
      const f = await filtroCentro();
      return Promise.all([
        base44.entities.Consulta.filter({ ...f, fecha_consulta: { $gte: inicio, $lte: fin } }, { sort: "-fecha_consulta", limit: 500 }),
        base44.entities.Cita.filter({ ...f, fecha_cita: { $gte: inicio, $lte: fin } }, { limit: 500 }),
        base44.entities.Medico.filter(f, { sort: "nombre_completo", limit: 100 }),
        base44.entities.Tratamiento.filter({ ...f, fecha_inicio: { $gte: inicio, $lte: fin } }, { limit: 500 }),
      ]);
    })()
      .then(([c, ci, m, t]) => {
        if (!activo) return;
        setConsultas(c?.items || []);
        setCitas(ci?.items || []);
        setMedicos(m?.items || []);
        setTratamientos(t?.items || []);
      })
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [inicio, fin]);

  const tarifaDe = (nombre) => Number(medicos.find((m) => m.nombre_completo === nombre)?.tarifa_consulta || 0);

  const { porEspecialidad, porMedico, porSede, totales } = useMemo(() => {
    const agrupar = (clave, valorDinero) => {
      const mapa = new Map();
      consultas.forEach((c) => {
        const k = clave(c) || "Sin dato";
        const actual = mapa.get(k) || { count: 0, monto: 0 };
        mapa.set(k, { count: actual.count + 1, monto: actual.monto + valorDinero(c) });
      });
      return [...mapa.entries()]
        .map(([nombre, v]) => ({ nombre, ...v }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    };

    const sedeDe = (c) => medicos.find((m) => m.nombre_completo === c.medico_nombre)?.consultorio_sede || "Sin sede";

    const esp = agrupar((c) => c.especialidad, (c) => tarifaDe(c.medico_nombre));
    const med = agrupar((c) => c.medico_nombre, (c) => tarifaDe(c.medico_nombre));
    const sede = agrupar(sedeDe, (c) => tarifaDe(c.medico_nombre));

    const ingresosConsultas = consultas.reduce((s, c) => s + tarifaDe(c.medico_nombre), 0);
    const abonadoTratamientos = tratamientos.reduce((s, t) => s + Number(t.monto_abonado || 0), 0);
    const pacientes = new Set(consultas.map((c) => c.paciente_id).filter(Boolean)).size;

    return {
      porEspecialidad: esp.map((r) => ({ especialidad: r.nombre, count: r.count, monto: r.monto })),
      porMedico: med.map((r) => ({ medico: r.nombre, count: r.count, monto: r.monto })),
      porSede: sede.map((r) => ({ sede: r.nombre, count: r.count, monto: r.monto })),
      totales: {
        consultas: consultas.length,
        pacientes,
        atendidas: citas.filter((c) => c.estado_cita === "Atendida").length,
        ingresos: ingresosConsultas + abonadoTratamientos,
      },
    };
  }, [consultas, citas, medicos, tratamientos]);

  const porEstadoCita = useMemo(() => {
    const mapa = new Map();
    citas.forEach((c) => {
      const k = c.estado_cita || "Sin estado";
      mapa.set(k, (mapa.get(k) || 0) + 1);
    });
    return [...mapa.entries()].map(([estado_cita, count]) => ({ estado_cita, count }));
  }, [citas]);

  const kpis = [
    { label: "Consultas", valor: totales.consultas, icon: Stethoscope },
    { label: "Pacientes atendidos", valor: totales.pacientes, icon: Users },
    { label: "Citas atendidas", valor: totales.atendidas, icon: CalendarCheck },
    { label: "Ingresos del período", valor: `$${money(totales.ingresos)}`, icon: DollarSign },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Tablero del centro"
        title="Reportes de producción"
        description="Producción por especialidad, médico y consultorio, con los ingresos generados en el período."
      >
        <Select className="w-[170px]" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
          {PERIODOS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </Select>
      </PageHeader>

      <p className="mb-4 text-[11.5px] text-muted-foreground">
        Período {inicio} al {fin} · los ingresos por consulta usan la tarifa configurada de cada médico.
      </p>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="surface p-4">
            <div className="flex items-start justify-between">
              <p className="field-label">{k.label}</p>
              <k.icon className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-1 font-heading text-2xl font-semibold">{cargando ? "—" : k.valor}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface p-4">
          <h2 className="mb-3 text-[13.5px] font-semibold">Por especialidad</h2>
          <Barras filas={porEspecialidad} etiqueta="especialidad" dinero />
        </section>
        <section className="surface p-4">
          <h2 className="mb-3 text-[13.5px] font-semibold">Por médico</h2>
          <Barras filas={porMedico} etiqueta="medico" dinero />
        </section>
        <section className="surface p-4">
          <h2 className="mb-3 text-[13.5px] font-semibold">Por consultorio / sede</h2>
          <Barras filas={porSede} etiqueta="sede" dinero />
        </section>
      </div>

      <section className="surface mt-4 p-4">
        <h2 className="mb-3 text-[13.5px] font-semibold">Estado de la agenda</h2>
        <Barras filas={porEstadoCita} etiqueta="estado_cita" />
      </section>

      <section className="surface mt-4 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-[13.5px] font-semibold">Médicos, especialidades y horarios</h2>
          <Link to="/medicos" className="text-[11.5px] font-semibold text-primary hover:underline">
            Editar horarios
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-2.5 font-semibold">Médico</th>
                <th className="px-4 py-2.5 font-semibold">Especialidad</th>
                <th className="px-4 py-2.5 font-semibold">Sede</th>
                <th className="px-4 py-2.5 font-semibold">Horario</th>
                <th className="px-4 py-2.5 text-right font-semibold">Tarifa</th>
              </tr>
            </thead>
            <tbody>
              {medicos.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-[12px] text-muted-foreground">Sin médicos registrados.</td></tr>
              )}
              {medicos.map((m) => (
                <tr key={m.id} className="border-b border-border/70 last:border-0">
                  <td className="px-4 py-2.5 text-[12px] font-semibold">{m.nombre_completo}</td>
                  <td className="px-4 py-2.5 text-[12px] text-muted-foreground">{m.especialidad_principal || "—"}</td>
                  <td className="px-4 py-2.5 text-[12px] text-muted-foreground">{m.consultorio_sede || "—"}</td>
                  <td className={cn("px-4 py-2.5 text-[11.5px]", m.horario ? "text-foreground/80" : "text-muted-foreground")}>
                    {m.horario || "Sin horario"}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[12px] font-semibold">${money(m.tarifa_consulta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface mt-4 p-4">
        <h2 className="mb-3 text-[13.5px] font-semibold">Tratamientos del período</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Presupuestado", valor: tratamientos.reduce((s, t) => s + Number(t.monto_total || 0), 0) },
            { label: "Abonado", valor: tratamientos.reduce((s, t) => s + Number(t.monto_abonado || 0), 0) },
            { label: "Por cobrar", valor: tratamientos.reduce((s, t) => s + Number(t.monto_total || 0) - Number(t.monto_abonado || 0), 0) },
          ].map((t) => (
            <div key={t.label} className="rounded-xl border border-border px-3 py-2.5">
              <p className="field-label">{t.label}</p>
              <p className="mt-0.5 font-heading text-[16px] font-semibold text-primary">${money(t.valor)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}