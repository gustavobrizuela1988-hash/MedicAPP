import { useState } from "react";
import { Check, ClipboardCopy, CornerDownLeft } from "lucide-react";
import { enviarAConsulta } from "@/lib/insercionClinica";

// Acciones comunes de las calculadoras: copiar el resultado o enviarlo
// a la consulta abierta para no transcribir cifras a mano.
export default function InsertarEnConsulta({ texto, origen, deshabilitado = false }) {
  const [copiado, setCopiado] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      setCopiado(false);
    }
  };

  const enviar = () => {
    if (enviarAConsulta(texto, origen)) {
      setEnviado(true);
      setTimeout(() => setEnviado(false), 2400);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
      <button
        onClick={copiar}
        disabled={deshabilitado || !texto}
        className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-primary/10 disabled:opacity-40"
      >
        {copiado ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
        {copiado ? "Copiado" : "Copiar"}
      </button>
      <button
        onClick={enviar}
        disabled={deshabilitado || !texto}
        className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20 disabled:opacity-40"
      >
        <CornerDownLeft className="h-3.5 w-3.5" />
        {enviado ? "Listo para la consulta" : "Enviar a la consulta"}
      </button>
    </div>
  );
}