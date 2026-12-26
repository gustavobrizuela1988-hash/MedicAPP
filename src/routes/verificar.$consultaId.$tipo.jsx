import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import DocLayout from "@/components/documentos/DocLayout";
import CuerpoDocumento from "@/components/documentos/CuerpoDocumento";
import { camposEspecialidad } from "@/lib/camposConsulta";
import { DOC_TIPOS } from "@/lib/clinica";
import { Button } from "@/components/forms/FormField";

export const Route = createFileRoute("/verificar/$consultaId/$tipo")({
  ssr: false,
  component: VerificarDocumento,
});

function VerificarDocumento() {
  const { consultaId, tipo } = Route.useParams();
  const [consulta, setConsulta] = useState(null);
  const [config, setConfig] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (consultaId === "demo-recipe") {
          setConsulta({
            id: "demo-recipe",
            id_consulta: "CON-DEMO-001",
            fecha_consulta: new Date().toISOString().slice(0, 10),
            paciente_nombre: "Camila D.",
            paciente_edad: "8 años",
            paciente_cedula: "V-27.334.810",
            paciente_alergias: "Polen",
            especialidad: "Pediatría",
            medico_nombre: "Dra. Valeria Mendoza",
            medico_especialidad: "Pediatría y Puericultura",
            medico_colegiatura: "MPPS 90421",
            diagnostico_cie10: "J00",
            diagnostico_descripcion: "Rinofaringitis aguda",
            plan_terapeutico: "1. Acetaminofén jarabe pediátrico 160mg/5ml — Tomar 5 ml vía oral cada 6 horas si presenta fiebre (>38°C).\n2. Solución salina nasal — 2 atomizaciones en cada fosa nasal cada 8 horas por 5 días.",
            indicaciones: "Mantener hidratación oral abundante. Signos de alarma: fiebre persistente >72h o dificultad respiratoria.",
          });
          setConfig({
            nombre_centro: "Clínica Demo Salud Integral",
            rif: "J-40123456-7",
            telefono: "0414-5550199",
            correo: "contacto@clinicademo.com",
            direccion: "Av. Principal de Las Mercedes, Edif. Salud Piso 3",
            mpps: "MPPS 90421",
            colegio_estado: "CM Distrito Capital",
            colegio_num: "CM-24591",
          });
          return;
        }
        let c = await base44.entities.Consulta.get(consultaId);
        if (!c) {
          const byCode = await base44.entities.Consulta.filter({ id_consulta: consultaId }, { limit: 1 });
          c = (byCode?.items || [])[0] || null;
        }
        if (!c) {
          const ord = await base44.entities.Orden.get(consultaId);
          if (ord?.consulta_id) c = await base44.entities.Consulta.get(ord.consulta_id);
          if (!c && ord) {
            c = {
              id: ord.id,
              id_consulta: ord.id_consulta || ord.id,
              fecha_consulta: ord.fecha_consulta,
              paciente_nombre: ord.paciente_nombre,
              paciente_cedula: ord.paciente_cedula,
              paciente_alergias: ord.paciente_alergias,
              medico_nombre: ord.medico_nombre,
              especialidad: ord.especialidad,
              diagnostico_cie10: ord.diagnostico_cie10,
              diagnostico_descripcion: ord.diagnostico_descripcion,
              plan_terapeutico: ord.plan_terapeutico,
              indicaciones: ord.indicaciones,
              examenes_solicitados: ord.examenes_solicitados,
              dias_reposo: ord.dias_reposo,
              centro_id: ord.centro_id,
            };
          }
        }
        setConsulta(c);
        if (c?.centro_id) {
          const cfgPage = await base44.entities.Configuracion.filter(
            { centro_id: c.centro_id },
            { limit: 1 }
          );
          setConfig((cfgPage?.items || [])[0] || null);
        } else {
          const cfgPage = await base44.entities.Configuracion.list({ limit: 1 });
          setConfig((cfgPage?.items || [])[0] || null);
        }
      } finally {
        setCargando(false);
      }
    })();
  }, [consultaId]);

  if (cargando) {
    return (
      <div className="grid min-h-screen place-items-center text-[13px] text-muted-foreground">
        Cargando documento médico verificado…
      </div>
    );
  }

  if (!consulta || !DOC_TIPOS[tipo]) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="surface max-w-md p-8 text-center">
          <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Documento no encontrado</h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            Este código QR no corresponde a un documento disponible en este momento.
          </p>
        </div>
      </div>
    );
  }

  const conCampos = { ...consulta, __campos: camposEspecialidad(consulta) };

  return (
    <div className="min-h-screen bg-secondary/40 px-3 py-6">
      <div className="no-print mx-auto mb-4 flex max-w-[8.5in] flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          Documento clínico verificado · {consulta.id_consulta}
        </div>
        <Button onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5" /> Imprimir / Guardar PDF
        </Button>
      </div>

      <div className="overflow-x-auto">
        <DocLayout consulta={consulta} config={config} tipo={tipo}>
          <CuerpoDocumento consulta={conCampos} tipo={tipo} />
        </DocLayout>
      </div>
    </div>
  );
}
