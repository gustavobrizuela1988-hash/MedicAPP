import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Stethoscope } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import MedicoForm from "@/components/medicos/MedicoForm";
import { Button } from "@/components/forms/FormField";
import { money } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/medicos")({ component: Medicos });

function Medicos() {
  const [medicos, setMedicos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editar, setEditar] = useState(null);

  const cargar = async () => {
    const f = await filtroCentro();
    const [m, e] = await Promise.all([
      base44.entities.Medico.filter(f, { sort: "nombre_completo", limit: 100 }),
      base44.entities.Especialidad.filter(f, { sort: "orden", limit: 100 }),
    ]);
    setMedicos(m?.items || []);
    setEspecialidades(e?.items || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Staff y sedes"
        title="Médicos"
        description="Especialidades, colegiatura MPPS, sede, horario y tarifa de cada profesional."
      >
        <Button onClick={() => { setEditar(null); setFormOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nuevo médico
        </Button>
      </PageHeader>

      {medicos.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <Stethoscope className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin médicos registrados</p>
          <Button variant="outline" onClick={() => setFormOpen(true)}>Registrar el primero</Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {medicos.map((m) => (
            <div key={m.id} className="surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold">{m.nombre_completo}</p>
                  <p className="text-[11.5px] text-muted-foreground">{m.especialidad_principal}</p>
                </div>
                <button
                  onClick={() => { setEditar(m); setFormOpen(true); }}
                  className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-secondary"
                  aria-label="Editar médico"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              <dl className="mt-3 space-y-1 text-[11.5px] text-muted-foreground">
                <div className="flex justify-between gap-2"><dt>MPPS</dt><dd className="font-medium text-foreground/80">{m.colegiatura_mpps || "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Sede</dt><dd className="font-medium text-foreground/80">{m.consultorio_sede || "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Horario</dt><dd className="font-medium text-foreground/80">{m.horario || "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Teléfono</dt><dd className="font-medium text-foreground/80">{m.telefono || "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt>Tarifa</dt><dd className="font-semibold text-primary">${money(m.tarifa_consulta)}</dd></div>
              </dl>
              {(m.especialidades_secundarias || []).length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {m.especialidades_secundarias.map((s) => (
                    <span key={s} className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium">{s}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <MedicoForm
        open={formOpen}
        onOpenChange={setFormOpen}
        medico={editar}
        especialidades={especialidades}
        onSaved={cargar}
      />
    </div>
  );
}