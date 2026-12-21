import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";
import { toISODate } from "@/lib/clinica";

const CATEGORIAS = {
  Ingreso: ["Consulta", "Tratamiento", "Vacunación", "Procedimiento", "Medicamentos", "Laboratorio", "Imágenes", "Otros"],
  Egreso: ["Vacunas", "Medicamentos", "Descartables", "Insumos médicos", "Nómina / Honorarios", "Alquiler", "Servicios", "Equipos", "Otros"],
};

const AREAS = ["General", "Pediatría", "Vacunación", "Enfermería", "Ginecología", "Cardiología", "Odontología", "Laboratorio", "Farmacia"];
const METODOS = ["Efectivo", "Pago móvil", "Transferencia", "Punto de venta", "Zelle", "Otro"];

export default function MovimientoForm({ onOpenChange, onSaved, usuario }) {
  const [tipo, setTipo] = useState("Ingreso");
  const [categoria, setCategoria] = useState("Consulta");
  const [area, setArea] = useState("General");
  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [concepto, setConcepto] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [precioUnitario, setPrecioUnitario] = useState("");
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState("Efectivo");
  const [paciente, setPaciente] = useState("");
  const [lote, setLote] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cambiarTipo = (nuevo) => {
    setTipo(nuevo);
    setCategoria(CATEGORIAS[nuevo][0]);
  };

  const recalcular = (nuevaCant, nuevoPrecio) => {
    const c = parseFloat(nuevaCant);
    const p = parseFloat(nuevoPrecio);
    if (!Number.isNaN(c) && !Number.isNaN(p) && c > 0 && p >= 0) {
      setMonto(String(Number((c * p).toFixed(2))));
    }
  };

  const guardar = async () => {
    const total = parseFloat(monto);
    if (Number.isNaN(total) || total <= 0) {
      setError("Escriba un monto válido mayor a cero.");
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
          area,
          concepto: concepto.trim() || `${categoria} · ${area}`,
          cantidad: Number(cantidad) || 1,
          precio_unitario: Number(precioUnitario) || total,
          monto: total,
          metodo_pago: metodo,
          paciente_nombre: paciente.trim(),
          lote: lote.trim(),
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
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar movimiento financiero</DialogTitle>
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
          <Field label="Área / Especialidad">
            <Select value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
          <Field label="Fecha">
            <TextInput type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Cantidad">
            <TextInput
              type="number"
              step="any"
              min="0"
              value={cantidad}
              onChange={(e) => {
                setCantidad(e.target.value);
                recalcular(e.target.value, precioUnitario);
              }}
              placeholder="1"
            />
          </Field>
          <Field label="Precio / Costo unitario (USD)">
            <TextInput
              type="number"
              step="any"
              min="0"
              value={precioUnitario}
              onChange={(e) => {
                setPrecioUnitario(e.target.value);
                recalcular(cantidad, e.target.value);
              }}
              placeholder="0.00"
            />
          </Field>
          <Field label="Monto total (USD)" className="sm:col-span-2" hint="Se calcula automáticamente o puedes escribir cualquier cantidad exacta.">
            <TextInput
              type="number"
              step="any"
              min="0"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label="Concepto / Descripción" className="sm:col-span-2">
            <TextInput
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder={tipo === "Ingreso" ? "Ej: Vacuna Pentavalente / Consulta" : "Ej: Compra de jeringas 3ml / Lote vacunas"}
            />
          </Field>
          <Field label="Método de pago">
            <Select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
              {METODOS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
          </Field>
          <Field label={tipo === "Ingreso" ? "Paciente (opcional)" : "Proveedor / Lote (opcional)"}>
            <TextInput value={paciente} onChange={(e) => setPaciente(e.target.value)} placeholder={tipo === "Ingreso" ? "Nombre del paciente" : "Droguería / Proveedor"} />
          </Field>
          <Field label="Lote / Referencia (opcional)" className="sm:col-span-2">
            <TextInput value={lote} onChange={(e) => setLote(e.target.value)} placeholder="Ej: LOTE-2026-A" />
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
