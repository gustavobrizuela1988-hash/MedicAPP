import { useState } from "react";
import DocumentoPreview from "@/components/documentos/DocumentoPreview";

// Botón que abre el documento en una vista previa dentro del CRM,
// sin abrir pestañas nuevas ni descargas automáticas.
export default function DocumentoLink({ consultaId, tipo, className, title, children }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" title={title} onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && (
        <DocumentoPreview consultaId={consultaId} tipo={tipo} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
}