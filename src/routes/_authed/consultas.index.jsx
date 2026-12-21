import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Stethoscope, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { catalogo, conReintento } from "@/lib/catalogo";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import { Button, Select, TextInput } from "@/components/forms/FormField";
import { fmtFecha } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/consultas/")({ component: Consultas });

function Consultas() {
  const [consultas, setConsultas] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEsp, setFiltroEsp] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    Promise.all([
      conReintento(async () => {
        const f = await filtroCentro();
        return base44.entities.Consulta.filter(f, { sort: "-fecha_consulta", limit: 200 });
      }),
      catalogo.especialidades(),
    ]).then(([c, e]) => {
      setConsultas(c?.items || []);
      setEspecialidades(e);
      setCargando(false);
    });
  }, []);

  const filtradas = useMemo(() => {
    const texto = q.trim().toLowerCase();
    return consultas.filter(
      (c) =>
        (!filtroEsp || c.especialidad === filtroEsp) &&
        (!texto ||
          [c.paciente_nombre, c.paciente_cedula, c.id_consulta, c.diagnostico_descripcion, c.medico_nombre].some((v) =>
            String(v || "").toLowerCase().includes(texto)
          ))
    );
  }, [consultas, filtroEsp, q]);

  return (
    <div>
      <PageHeader
        eyebrow="Historia clínica electrónica"
        title="Consultas"
        description="Evolución multiespecialidad con signos vitales, diagnóstico CIE-10 y plan terapéutico."
      >
        <Link
          to="/consultas/nueva"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[12.5px] font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" /> Nueva consulta
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="surface flex min-w-[220px] flex-1 items-center gap-2 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <TextInput
            className="border-0 bg-transparent p-0 shadow-none focus:ring-0"
            placeholder="Paciente, cédula, diagnóstico o código…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select className="max-w-[240px]" value={filtroEsp} onChange={(e) => setFiltroEsp(e.target.value)}>
          <option value="">Todas las especialidades</option>
          {especialidades.map((e) => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
        </Select>
      </div>

      <div className="surface overflow-hidden">
        {cargando ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-secondary/60" />)}
          </div>
        ) : filtradas.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <Stethoscope className="h-7 w-7 text-muted-foreground/50" />
            <p className="text-[13px] font-medium">Sin consultas registradas</p>
            <Link to="/consultas/nueva" className="text-[12px] font-semibold text-primary hover:underline">
              Registrar la primera consulta
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {filtradas.map((c) => (
              <li key={c.id}>
                <Link
                  to="/consultas/$consultaId"
                  params={{ consultaId: c.id }}
                  className="grid gap-1.5 px-4 py-3 transition-colors hover:bg-secondary/40 lg:grid-cols-[90px_1.4fr_1fr_1fr_110px] lg:items-center lg:gap-3"
                >
                  <span className="font-mono text-[11.5px] font-semibold text-primary">{c.id_consulta}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold">{c.paciente_nombre}</span>
                    <span className="text-[11px] text-muted-foreground">{c.paciente_cedula} · {c.paciente_edad}</span>
                  </span>
                  <span className="min-w-0 text-[12px] text-muted-foreground">
                    <span className="block truncate">{c.diagnostico_cie10 ? `${c.diagnostico_cie10} · ` : ""}{c.diagnostico_descripcion || "Sin diagnóstico"}</span>
                    <span className="text-[11px]">{c.medico_nombre}</span>
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-center text-[10.5px] font-semibold text-secondary-foreground lg:justify-self-start">
                    {c.especialidad}
                  </span>
                  <span className="text-[11.5px] text-muted-foreground">{fmtFecha(c.fecha_consulta)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}