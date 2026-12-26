import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import { conCentro } from "@/lib/centroActual";
import { money, toISODate } from "@/lib/clinica";

const CATEGORIAS = {
  Ingreso: ["Consulta", "Tratamiento", "Vacunación", "Procedimiento", "Medicamentos", "Laboratorio", "Imágenes", "Otros"],
  Egreso: ["Vacunas", "Medicamentos", "Descartables", "Insumos médicos", "Nómina / Honorarios", "Alquiler", "Servicios", "Equipos", "Otros"],
};

const AREAS = ["General", "Pediatría", "Vacunación", "Enfermería", "Ginecología", "Cardiología", "Odontología", "Laboratorio", "Farmacia"];
const METODOS = ["Efectivo", "Pago móvil", "Transferencia", "Punto de venta", "Zelle", "Otro"];

export default function MovimientoForm({ onOpenChange, onSaved, usuario, tasaDia = 52 }) {
  const [tipo, setTipo] = useState("Ingreso");
  const [categoria, setCategoria] = useState("Consulta");
  const [area, setArea] = useState("General");
  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [concepto, setConcepto] = useState("");
  const [moneda, setMoneda] = useState("USD");
  const [tasaCambio, setTasaCambio] = useState(String(tasaDia || 52));
  const [cantidad, setCantidad] = useState("1");
  const [precioUnitario, setPrecioUnitario] = useState("");
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState("Efectivo");
  const [moneda, setMoneda] = useState("USD");
  const [tasa, setTasa] = useState(() => {
    // Solo se reutiliza la tasa cargada hoy en este equipo.
    try {
      const g = JSON.parse(localStorage.getItem("medicapp_tasa") || "null");
      return g?.fecha === toISODate(new Date()) ? String(g.tasa) : "";
    } catch {
      return "";
    }
  });
  const [paciente, setPaciente] = useState("");
  const [medicoNombre, setMedicoNombre] = useState("");
  const [comisionPct, setComisionPct] = useState("50");
  const [medicos, setMedicos] = useState([]);
  const [lote, setLote] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    catalogo.medicos().then(setMedicos).catch(() => {});
  }, []);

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
    const bruto = parseFloat(monto);
    const tasa = parseFloat(tasaCambio) || 1;
    if (Number.isNaN(bruto) || bruto <= 0) {
      setError("Escriba un monto válido mayor a cero.");
      return;
    }
    const montoUsd = moneda === "Bs" ? Number((bruto / tasa).toFixed(2)) : bruto;
    const montoBs = moneda === "Bs" ? bruto : Number((bruto * tasa).toFixed(2));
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
          moneda,
          tasa_cambio: tasa,
          cantidad: Number(cantidad) || 1,
          precio_unitario: Number(precioUnitario) || bruto,
          monto: montoUsd,
          monto_bs: montoBs,
          metodo_pago: metodo,
          paciente_nombre: paciente.trim(),
          medico_nombre: medicoNombre,
          comision_pct: Number(comisionPct) || 0,
          lote: lote.trim(),
          usuario_nombre: usuario?.full_name || "",
        })
      );
      if (moneda === "Bs") {
        try {
          localStorage.setItem("medicapp_tasa", JSON.stringify({ tasa: tasaNum, fecha: toISODate(new Date()) }));
        } catch {
          // Sin almacenamiento: la tasa se escribe cada vez.
        }
      }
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
          <Field label="Moneda de cobro">
            <Select value={moneda} onChange={(e) => setMoneda(e.target.value)}>
              <option value="USD">Dólares (USD)</option>
              <option value="Bs">Bolívares (Bs)</option>
            </Select>
          </Field>
          <Field label="Tasa del día (Bs/USD)">
            <TextInput type="number" step="any" min="0" value={tasaCambio} onChange={(e) => setTasaCambio(e.target.value)} />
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
          <Field label={`Precio / Costo unitario (${moneda})`}>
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
          <Field
            label={`Monto total (${moneda})`}
            className="sm:col-span-2"
            hint={
              monto && Number(tasaCambio) > 0
                ? moneda === "Bs"
                  ? `Equivale a $${money(Number(monto) / Number(tasaCambio))} USD`
                  : `Equivale a Bs ${money(Number(monto) * Number(tasaCambio))}`
                : "Se calcula automáticamente o puedes escribir cualquier cantidad exacta."
            }
          >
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
          {tipo === "Ingreso" && (
            <>
              <Field label="Médico (para comisión)">
                <Select value={medicoNombre} onChange={(e) => setMedicoNombre(e.target.value)}>
                  <option value="">Sin asignar</option>
                  {medicos.map((m) => <option key={m.id} value={m.nombre_completo}>{m.nombre_completo}</option>)}
                </Select>
              </Field>
              <Field label="% Comisión médica">
                <TextInput type="number" min="0" max="100" value={comisionPct} onChange={(e) => setComisionPct(e.target.value)} />
              </Field>
            </>
          )}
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
