import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { invalidarCatalogo } from "@/lib/catalogo";
import { filtroCentro } from "@/lib/centroActual";
import { registrarAuditoria } from "@/lib/auditoria";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import EspecialidadForm from "@/components/especialidades/EspecialidadForm";

export const Route = createFileRoute("/_authed/especialidades")({ component: Especialidades });

function Especialidades() {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState(null);

  const cargar = async () => {
    const f = await filtroCentro();
    const page = await base44.entities.Especialidad.filter(f, { sort: "orden", limit: 100 });
    setLista(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const eliminar = async (esp) => {
    if (!window.confirm(`¿Eliminar la especialidad "${esp.nombre}"?`)) return;
    await base44.entities.Especialidad.delete(esp.id);
    await registrarAuditoria("Especialidad", "Eliminar", esp.nombre, esp.id);
    invalidarCatalogo();
    toast.success("Especialidad eliminada.");
    cargar();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Plantillas clínicas"
        title="Especialidades"
        description="Configure las especialidades de su centro y sus campos clínicos personalizados para las consultas."
      >
        <Button onClick={() => { setEditando(null); setFormOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nueva especialidad
        </Button>
      </PageHeader>

      {cargando ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-secondary/60" />)}
        </div>
      ) : lista.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <SlidersHorizontal className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin especialidades configuradas</p>
          <p className="text-[12px] text-muted-foreground">Cree la primera especialidad para personalizar sus consultas.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((e) => (
            <div key={e.id} className="surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-[14.5px] font-semibold">{e.nombre}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {e.descripcion || "Plantilla clínica estándar"}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${e.activa !== false ? "bg-emerald-500/12 text-emerald-700" : "bg-secondary text-muted-foreground"}`}>
                    {e.activa !== false ? "Activa" : "Inactiva"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {Array.isArray(e.campos) && e.campos.length > 0
                    ? `${e.campos.length} campo(s) personalizado(s)`
                    : "Campos base de consulta"}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                <Link
                  to="/especialidades/$especialidadId"
                  params={{ especialidadId: e.id }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                >
                  Ver detalle <ArrowRight className="h-3 w-3" />
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => { setEditando(e); setFormOpen(true); }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    title="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => eliminar(e)}
                    className="rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                    title="Eliminar"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <EspecialidadForm
        open={formOpen}
        onOpenChange={setFormOpen}
        especialidad={editando}
        onSaved={cargar}
      />
    </div>
  );
}
