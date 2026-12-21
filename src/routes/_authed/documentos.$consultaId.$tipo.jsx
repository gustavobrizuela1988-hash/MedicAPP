import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import DocLayout from "@/components/documentos/DocLayout";
import CuerpoDocumento from "@/components/documentos/CuerpoDocumento";
import { camposEspecialidad } from "@/lib/camposConsulta";
import { DOC_TIPOS, toISODate } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/documentos/$consultaId/$tipo")({ component: Documento });

function Documento() {
  const { consultaId, tipo } = Route.useParams();
  const [consulta, setConsulta] = useState(null);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    if (!DOC_TIPOS[tipo]) return;
    (async () => {
      const [c, cfg] = await Promise.all([
        base44.entities.Consulta.get(consultaId),
        catalogo.configuracion(),
      ]);
      setConsulta(c);
      setConfig(cfg);

      const ordenes = await base44.entities.Orden.filter({ consulta_id: consultaId }, { limit: 1 });
      const orden = (ordenes?.items || [])[0];
      if (orden) {
        const docs = orden.documentos || [];
        if (!docs.some((d) => String(d).startsWith(`${tipo}::`))) {
          await base44.entities.Orden.update(orden.id, {
            documentos: [...docs, `${tipo}::${toISODate(new Date())}`],
          });
        }
      }
    })();
  }, [consultaId, tipo]);

  if (!consulta) return <div className="h-96 animate-pulse rounded-2xl bg-secondary/60" />;

  const conCampos = { ...consulta, __campos: camposEspecialidad(consulta) };

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="eyebrow">Emisión documental</p>
          <h1 className="text-[18px] font-semibold">{DOC_TIPOS[tipo]?.label || "Documento"}</h1>
          <p className="text-[12px] text-muted-foreground">
            {consulta.id_consulta} · {consulta.paciente_nombre} · tamaño carta
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[12.5px] font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          <Printer className="h-3.5 w-3.5" /> Imprimir / Guardar PDF
        </button>
      </div>

      <div className="overflow-x-auto pb-6">
        <DocLayout consulta={consulta} config={config} tipo={tipo}>
          <CuerpoDocumento consulta={conCampos} tipo={tipo} />
        </DocLayout>
      </div>
    </div>
  );
}