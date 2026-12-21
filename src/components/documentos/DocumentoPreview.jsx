import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import DocLayout from "@/components/documentos/DocLayout";
import CuerpoDocumento from "@/components/documentos/CuerpoDocumento";
import { camposEspecialidad } from "@/lib/camposConsulta";
import { DOC_TIPOS, toISODate } from "@/lib/clinica";

export default function DocumentoPreview({ consultaId, tipo, open, onOpenChange }) {
  const [consulta, setConsulta] = useState(null);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    if (!open || !consultaId || !DOC_TIPOS[tipo]) return;
    let activo = true;
    setConsulta(null);

    (async () => {
      const [c, cfg] = await Promise.all([
        base44.entities.Consulta.get(consultaId),
        catalogo.configuracion(),
      ]);
      if (!activo) return;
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

    return () => {
      activo = false;
    };
  }, [open, consultaId, tipo]);

  const conCampos = consulta ? { ...consulta, __campos: camposEspecialidad(consulta) } : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[900px] gap-0 p-0">
        <DialogHeader className="border-b border-border px-5 py-4 text-left">
          <DialogTitle className="text-[15px]">{DOC_TIPOS[tipo]?.label || "Documento"}</DialogTitle>
          <p className="text-[11.5px] text-muted-foreground">
            {consulta ? `${consulta.id_consulta} · ${consulta.paciente_nombre} · tamaño carta` : "Cargando documento…"}
          </p>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
          <p className="text-[11px] text-muted-foreground">Revise el documento antes de descargarlo.</p>
          {consulta && (
            <Link
              to="/documentos/$consultaId/$tipo"
              params={{ consultaId, tipo }}
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir / Guardar PDF
            </Link>
          )}
        </div>

        <div className="max-h-[70vh] overflow-auto bg-secondary/40 p-4">
          {conCampos ? (
            <DocLayout consulta={consulta} config={config} tipo={tipo}>
              <CuerpoDocumento consulta={conCampos} tipo={tipo} />
            </DocLayout>
          ) : (
            <div className="mx-auto h-[9in] w-[8.5in] max-w-full animate-pulse rounded bg-white" />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}