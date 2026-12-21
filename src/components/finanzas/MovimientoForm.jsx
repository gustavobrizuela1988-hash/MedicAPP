import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";
import { toISODate } from "@/lib/clinica";

const CATEGORIAS = {
  Ingreso: ["Consulta", "Tratamiento", "Procedimiento", "Laboratorio", "Imágenes", "Otros"],
  Egreso: ["Insumos", "Nómina", "Alquiler", "Servicios", "Otros"],
};

const METODOS = ["Efectivo", "Pago móvil", "Transferencia", "Punto de venta", "Zelle", "Otro"];

export default function MovimientoForm({ onOpenChange, onSaved, usuario }) {
  const [tipo, setTipo] = useState("Ingreso");
  const [categoria, setCategoria] = useState("Consulta");
  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState("Efectivo");
  const [paciente, setPaciente] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cambiarTipo = (nuevo) => {
    setTipo(nuevo);
    setCategoria(CATEGORIAS[nuevo][0]);
  };

  const guardar = async () => {
    if (!monto || Number(monto) <= 0) {
      setError("Escriba un monto mayor a cero.");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      await base44.entities.Movimiento.create(
        await conCentro({
          fecha,
          tipo,
          categoria,
          concepto: concepto.trim(),
          monto: Number(monto),
          metodo_pago: metodo,
          paciente_nombre: paciente.trim(),
          usuario_nombre: usuario?.full_name || "",
        })
      );
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el movimiento.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo movimiento</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tipo">
            <Select value={tipo} onChange={(e) => cambiarTipo(e.target.value)}>
              <option>Ingreso</option>
              <option>Egreso</option>
            </Select>
          </Field>
          <Field label="Categoría">
            <Select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS[tipo].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Fecha">
            <TextInput type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Monto (USD)">
            <TextInput type="number" min="0" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0" />
          </Field>
          <Field label="Concepto" className="sm:col-span-2">
            <TextInput
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder={tipo === "Ingreso" ? "Consulta de control" : "Compra de insumos"}
            />
          </Field>
          <Field label="Método de pago">
            <Select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
              {METODOS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
          </Field>
          <Field label="Paciente (opcional)">
            <TextInput value={paciente} onChange={(e) => setPaciente(e.target.value)} />
          </Field>
          {error && <p className="sm:col-span-2 text-[11.5px] font-medium text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar movimiento"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}