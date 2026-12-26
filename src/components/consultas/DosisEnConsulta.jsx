import { useState } from "react";
import { Field, Select, TextInput } from "@/components/forms/FormField";
import { MEDICAMENTOS_PEDIATRICOS, calcularDosis, redondear } from "@/lib/herramientasEspecialidad";

const OTRO = { nombre: "", dosis: "", unidad: "dosis", tomas: "3", mg: "", ml: "", maxDia: "" };

function edadEnMeses(fecha) {
  if (!fecha) return null;
  const n = new Date(`${String(fecha).slice(0, 10)}T00:00:00`);
  const h = new Date();
  const m = (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth() - (h.getDate() < n.getDate() ? 1 : 0);
  return Number.isFinite(m) && m >= 0 ? m : null;
}

export default function DosisEnConsulta({ paciente, peso, talla, onInsertar }) {
  const [medId, setMedId] = useState("");
  const [nivel, setNivel] = useState("dosisMin");
  const [otro, setOtro] = useState(OTRO);
  const [revisado, setRevisado] = useState("");

  const pesoNum = Number(peso);
  const edad = edadEnMeses(paciente?.fecha_nacimiento);
  const alergias = paciente?.alergias_criticas || "";
  const cambiar = (k) => (e) => setOtro((o) => ({ ...o, [k]: e.target.value }));

  let med = MEDICAMENTOS_PEDIATRICOS.find((m) => m.id === medId);
  const pesoValido = pesoNum >= 0.5 && pesoNum <= 120;
  const tallaNum = Number(talla);
  const tallaValida = tallaNum >= 30 && tallaNum <= 220;
  // Superficie corporal (Mosteller), solo para dosis en mg/m².
  const sc = pesoValido && tallaValida ? Math.sqrt((tallaNum * pesoNum) / 3600) : null;
  const faltan = [];

  if (medId === "otro") {
    const d = Number(otro.dosis), mg = Number(otro.mg), ml = Number(otro.ml), max = Number(otro.maxDia), t = Number(otro.tomas);
    if (!otro.nombre.trim()) faltan.push("nombre");
    if (!(d > 0)) faltan.push("dosis indicada");
    if (!(Number.isInteger(t) && t >= 1 && t <= 24)) faltan.push("tomas al día (1 a 24)");
    if (!(mg > 0 && ml > 0)) faltan.push("concentración (mg y ml)");
    if (!(max > 0)) faltan.push("máximo por día");
    if (otro.unidad === "m2" && !sc) faltan.push("peso y talla válidos");
    if (!faltan.length && pesoValido) {
      let porKg = d;
      if (otro.unidad === "m2") porKg = (d * sc) / pesoNum;
      if (otro.unidad === "fija") porKg = d / pesoNum;
      const unidad = otro.unidad === "dosis" ? "dosis" : "dia";
      med = { nombre: otro.nombre.trim(), presentacion: `${mg} mg / ${ml} ml`, concentracion: mg / ml, unidad, dosisMin: porKg, dosisMax: porKg, intervalo: 24 / t, intervaloTexto: `cada ${redondear(24 / t)} horas`, maxDiaMg: max };
    }
  }

  const elegida = med && { ...med, dosisMin: med[nivel], dosisMax: med[nivel] };
  const res = elegida && pesoValido ? calcularDosis(elegida, pesoNum, edad) : null;
  const bloqueado = Boolean(med?.edadMinima && edad !== null && edad < med.edadMinima);
  const texto = res &&
    `${med.nombre} (${med.presentacion}): ${redondear(res.mlMax, 2)} ml (${redondear(res.mgMax)} mg) ${med.intervaloTexto}. Peso: ${pesoNum} kg.`;
  const clave = `${texto}|${alergias}`;
  const faltaRevisar = Boolean(alergias) && revisado !== clave;

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-3 space-y-2">
      <p className="text-[12px] font-semibold text-primary">Calculadora de dosis pediátrica</p>
      <Field label="Medicamento">
        <Select value={medId} onChange={(e) => setMedId(e.target.value)}>
          <option value="">Seleccione…</option>
          {MEDICAMENTOS_PEDIATRICOS.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          <option value="otro">Otro medicamento (datos manuales)</option>
        </Select>
      </Field>
      {medId === "otro" && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nombre" className="col-span-2"><TextInput value={otro.nombre} onChange={cambiar("nombre")} /></Field>
          <Field label="Dosis indicada (número)"><TextInput type="number" value={otro.dosis} onChange={cambiar("dosis")} /></Field>
          <Field label="La dosis es">
            <Select value={otro.unidad} onChange={cambiar("unidad")}>
              <option value="dosis">mg por kg, en cada toma</option>
              <option value="dia">mg por kg, al día</option>
              <option value="m2">mg por m², al día (usa talla)</option>
              <option value="fija">mg fijos al día (según edad)</option>
            </Select>
          </Field>
          <Field label="Tomas al día"><TextInput type="number" value={otro.tomas} onChange={cambiar("tomas")} /></Field>
          <Field label="El envase trae (mg)"><TextInput type="number" value={otro.mg} onChange={cambiar("mg")} /></Field>
          <Field label="En cuántos ml"><TextInput type="number" value={otro.ml} onChange={cambiar("ml")} /></Field>
          <Field label="Máximo por día (mg)"><TextInput type="number" value={otro.maxDia} onChange={cambiar("maxDia")} /></Field>
        </div>
      )}
      {med && med.dosisMin !== med.dosisMax && (
        <Field label="Dosis a usar">
          <Select value={nivel} onChange={(e) => setNivel(e.target.value)}>
            <option value="dosisMin">{med.dosisMin} mg/kg (mínima)</option>
            <option value="dosisMax">{med.dosisMax} mg/kg (máxima)</option>
          </Select>
        </Field>
      )}
      {!pesoValido && <p className="text-[11px] text-destructive">Registre el peso (0,5 a 120 kg) en Signos vitales.</p>}
      {faltan.length > 0 && <p className="text-[11px] text-destructive">Falta: {faltan.join(", ")}.</p>}
      {talla && !tallaValida && <p className="text-[11px] text-destructive">Revise la talla: {talla} cm no es un valor válido.</p>}
      {edad === null && <p className="text-[11px] text-destructive">Paciente sin fecha de nacimiento: verifique la edad.</p>}
      {bloqueado && <p className="text-[11px] font-semibold text-destructive">No indicado en menores de {med.edadMinima} meses.</p>}
      {res && !bloqueado && (
        <>
          <p className="text-[12.5px] font-semibold">{texto}</p>
          {res.alertas.map((a) => <p key={a} className="text-[11px] text-destructive">{a}</p>)}
          {alergias && (
            <label className="flex gap-2 text-[11px] text-destructive">
              <input type="checkbox" checked={!faltaRevisar} onChange={(e) => setRevisado(e.target.checked ? clave : "")} />
              Alergias registradas: {alergias}. Confirmo que este medicamento es compatible.
            </label>
          )}
          <button type="button" disabled={faltaRevisar} onClick={() => onInsertar(texto)}
            className="rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground disabled:opacity-40">
            Agregar al récipe
          </button>
        </>
      )}
      <p className="text-[10px] text-muted-foreground">Verifique la dosis según la indicación y la ficha técnica.</p>
    </div>
  );
}
