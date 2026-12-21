import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import PanelHerramientas from "@/components/especialidades/PanelHerramientas";
import PlantillaCampos from "@/components/especialidades/PlantillaCampos";
import MedicosEspecialidad from "@/components/especialidades/MedicosEspecialidad";
import ConsultasEspecialidad from "@/components/especialidades/ConsultasEspecialidad";
import { parseCampos } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/especialidades_/$especialidadId")({ component: AreaEspecialidad });

function AreaEspecialidad() {
  const { especialidadId } = Route.useParams();
  const [esp, setEsp] = useState(null);
  const [medicos, setMedicos] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let activo = true;
    (async () => {
      const e = await base44.entities.Especialidad.get(especialidadId);
      const [medPage, consPage, totalCons] = await Promise.all([
        base44.entities.Medico.list({ sort: "nombre_completo", limit: 200 }),
        base44.entities.Consulta.filter({ especialidad: e.nombre }, { sort: "-fecha_consulta", limit: 6 }),
        base44.entities.Consulta.count({ especialidad: e.nombre }),
      ]);
      if (!activo) return;
      setEsp(e);
      setMedicos(
        (medPage?.items || []).filter(
          (m) => m.especialidad_principal === e.nombre || (m.especialidades_secundarias || []).includes(e.nombre)
        )
      );
      setConsultas(consPage?.items || []);
      setTotal(totalCons || 0);
    })();
    return () => {
      activo = false;
    };
  }, [especialidadId]);

  if (!esp) return <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />;

  return (
    <div>
      <Link
        to="/especialidades"
        className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Especialidades
      </Link>

      <PageHeader
        eyebrow="Área de la especialidad"
        title={esp.nombre}
        description={esp.descripcion || "Herramientas clínicas, plantilla de campos y actividad de la especialidad."}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <PanelHerramientas especialidad={esp} />
          <ConsultasEspecialidad consultas={consultas} total={total} />
        </div>
        <div className="space-y-4">
          <PlantillaCampos campos={parseCampos(esp.campos || [])} />
          <MedicosEspecialidad medicos={medicos} />
        </div>
      </div>
    </div>
  );
}