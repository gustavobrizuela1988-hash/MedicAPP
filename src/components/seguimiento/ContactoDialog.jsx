import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";
import { registrarAuditoria } from "@/lib/auditoria";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

const RESULTADOS = ["Sin contactar", "Contactado", "Reprogramado", "No desea continuar", "Sin respuesta"];
const CANALES = ["WhatsApp", "Llamada", "Correo", "Presencial"];

export default function ContactoDialog({ open, onOpenChange, item, seguimiento, onSaved }) {
  const [canal, setCanal] = useState(seguimiento?.canal || "WhatsApp");
  const [resultado, setResultado] = useState(seguimiento?.resultado || "Contactado");
  const [nota, setNota] = useState(seguimiento?.nota || "");
  const [proxima, setProxima] = useState(seguimiento?.proxima_accion || "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const guardar = async () => {
    if (!item) return;
    setGuardando(true);
    setError("");
    try {
      const payload = await conCentro({
        tipo: item.tipo,
        paciente_id: item.paciente_id || "",
        paciente_nombre: item.paciente_nombre || "",
        telefono: item.telefono || "",
        cita_id: item.cita_id || "",
        tratamiento_id: item.tratamiento_id || "",
        fecha_referencia: item.referencia || "",
        canal,
        resultado,
        nota,
        proxima_accion: proxima || null,
        estado: ["Reprogramado", "No desea continuar"].includes(resultado) ? "Cerrado" : "Abierto",
      });
      const guardado = seguimiento?.id
        ? await base44.entities.Seguimiento.update(seguimiento.id, payload)
        : await base44.entities.Seguimiento.create(payload);
      await registrarAuditoria(
        "Seguimiento",
        seguimiento?.id ? "Editar" : "Crear",
        `${item.tipo} · ${item.paciente_nombre} · ${resultado}`,
        guardado?.id
      );
      toast.success("Contacto registrado.");
      onSaved?.(guardado || { ...payload, id: seguimiento?.id });
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el contacto.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar contacto</DialogTitle>
          <DialogDescription>
            {item?.paciente_nombre} · {item?.tipo}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Canal">
            <Select value={canal} onChange={(e) => setCanal(e.target.value)}>
              {CANALES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Resultado">
            <Select value={resultado} onChange={(e) => setResultado(e.target.value)}>
              {RESULTADOS.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </Field>
          <Field label="Próxima acción" className="sm:col-span-2" hint="Si queda pendiente volver a llamar o confirmar.">
            <TextInput type="date" value={proxima || ""} onChange={(e) => setProxima(e.target.value)} />
          </Field>
          <Field label="Nota del contacto" className="sm:col-span-2">
            <TextArea rows={3} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Qué respondió el paciente, nueva fecha propuesta…" />
          </Field>
        </div>

        {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] font-medium text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Guardar contacto"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}