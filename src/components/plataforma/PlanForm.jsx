import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, TextArea, TextInput } from "@/components/forms/FormField";
import { guardarPlan } from "@/lib/planes";

// El propietario ajusta el nombre, el resumen y el precio mensual del módulo.
export default function PlanForm({ plan, onOpenChange, onSaved }) {
  const [nombre, setNombre] = useState(plan?.nombre || "");
  const [resumen, setResumen] = useState(plan?.resumen || "");
  const [precio, setPrecio] = useState(String(plan?.precio ?? ""));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await guardarPlan({
        id: plan?.id,
        codigo: plan?.codigo,
        nombre: nombre.trim() || plan?.nombre,
        resumen: resumen.trim() || plan?.resumen,
        precio,
      });
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el módulo.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar módulo</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <Field label="Nombre del módulo">
            <TextInput value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </Field>
          <Field label="Mensualidad (USD)" hint="Precio de referencia al crear un centro cliente.">
            <TextInput type="number" min="0" value={precio} onChange={(e) => setPrecio(e.target.value)} />
          </Field>
          <Field label="Resumen">
            <TextArea rows={3} value={resumen} onChange={(e) => setResumen(e.target.value)} />
          </Field>
          {error && <p className="text-[11.5px] font-medium text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar módulo"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}