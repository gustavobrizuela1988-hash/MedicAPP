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
        const c = await base44.entities.Consulta.get(consultaId);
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
