import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ExternalLink, Plus, Search, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { eliminarPacienteCompleto } from "@/lib/eliminacion";
import { base44 } from "@/api/base44Client";
import { conReintento } from "@/lib/catalogo";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import PacienteForm from "@/components/pacientes/PacienteForm";
import { Button, TextInput } from "@/components/forms/FormField";
import { edadDetalle } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/pacientes/")({ component: Pacientes });

function Pacientes() {
  const [pacientes, setPacientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const cargar = async () => {
    const page = await conReintento(async () => {
      const f = await filtroCentro();
      return base44.entities.Paciente.filter(f, { sort: "-created_date", limit: 300 });
    }).catch(() => null);
    setPacientes(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return pacientes;
    return pacientes.filter((p) =>
      [p.nombre_completo, p.cedula, p.codigo, p.telefono].some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [pacientes, busqueda]);

  const eliminarPaciente = async (e, p) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`¿Eliminar a "${p.nombre_completo}" y TODO su historial clínico (consultas, citas, órdenes y tratamientos)?`)) return;
    await eliminarPacienteCompleto(p);
    toast.success("Paciente e historial eliminados.");
    cargar();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Directorio clínico"
        title="Pacientes"
        description="Correlativo automático, edad calculada y alerta de alergias críticas en cada ficha."
      >
        <a
          href="/portal"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-semibold hover:bg-secondary"
        >
          <ExternalLink className="h-3.5 w-3.5 text-primary" /> Portal del Paciente
        </a>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Nuevo paciente
        </Button>
      </PageHeader>

      <div className="surface mb-4 flex items-center gap-2 px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <TextInput
          className="border-0 bg-transparent p-0 shadow-none focus:ring-0"
          placeholder="Buscar por nombre, cédula, código o teléfono…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <span className="shrink-0 text-[11.5px] text-muted-foreground">{filtrados.length} registros</span>
      </div>

      <div className="surface overflow-hidden">
        <div className="hidden grid-cols-[90px_1.6fr_120px_90px_110px_130px_48px] gap-3 border-b border-border bg-secondary/40 px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground lg:grid">
          <span>Código</span><span>Paciente</span><span>Cédula</span><span>Edad</span><span>Sexo</span><span>Teléfono</span><span></span>
        </div>
        {cargando ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-secondary/60" />)}
          </div>
        ) : filtrados.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <UserRound className="h-7 w-7 text-muted-foreground/50" />
            <p className="text-[13px] font-medium">Sin pacientes registrados</p>
            <p className="max-w-sm text-[12px] text-muted-foreground">
              Cree el primer paciente para empezar a construir la historia clínica.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {filtrados.map((p) => (
              <li key={p.id} className="relative flex items-center">
                <Link
                  to="/pacientes/$pacienteId"
                  params={{ pacienteId: p.id }}
                  className="grid flex-1 gap-2 px-4 py-3 transition-colors hover:bg-secondary/40 lg:grid-cols-[90px_1.6fr_120px_90px_110px_130px_48px] lg:items-center lg:gap-3"
                >
                  <span className="font-mono text-[11.5px] font-semibold text-primary">{p.codigo || "—"}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-[13.5px] font-semibold">{p.nombre_completo}</span>
                    {p.alergias_criticas && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-destructive">
                        <AlertTriangle className="h-2.5 w-2.5" /> Alergia
                      </span>
                    )}
                  </span>
                  <span className="text-[12px] text-muted-foreground">{p.cedula}</span>
                  <span className="text-[12px] text-muted-foreground">{edadDetalle(p.fecha_nacimiento).texto}</span>
                  <span className="text-[12px] text-muted-foreground">{p.sexo}</span>
                  <span className="text-[12px] text-muted-foreground">{p.telefono || "—"}</span>
                  <span />
                </Link>
                <button
                  onClick={(e) => eliminarPaciente(e, p)}
                  title="Eliminar paciente y todo su historial"
                  className="mr-3 rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <PacienteForm open={formOpen} onOpenChange={setFormOpen} onSaved={cargar} />
    </div>
  );
}