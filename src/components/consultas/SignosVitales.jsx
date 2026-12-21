import { Field, TextInput } from "@/components/forms/FormField";
import { calcIMC } from "@/lib/clinica";

export default function SignosVitales({ form, set }) {
  const imc = calcIMC(form.peso_kg, form.talla_cm);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Field label="Tensión arterial">
        <TextInput value={form.tension_arterial} onChange={set("tension_arterial")} placeholder="120/80" />
      </Field>
      <Field label="Frec. cardíaca">
        <TextInput type="number" value={form.frecuencia_cardiaca} onChange={set("frecuencia_cardiaca")} placeholder="72" />
      </Field>
      <Field label="Frec. respiratoria">
        <TextInput type="number" value={form.frecuencia_respiratoria} onChange={set("frecuencia_respiratoria")} placeholder="18" />
      </Field>
      <Field label="Temperatura °C">
        <TextInput type="number" step="0.1" value={form.temperatura} onChange={set("temperatura")} placeholder="36.5" />
      </Field>
      <Field label="Saturación O₂ %">
        <TextInput type="number" value={form.saturacion} onChange={set("saturacion")} placeholder="98" />
      </Field>
      <Field label="Peso (kg)">
        <TextInput type="number" step="0.1" value={form.peso_kg} onChange={set("peso_kg")} placeholder="68.5" />
      </Field>
      <Field label="Talla (cm)">
        <TextInput type="number" value={form.talla_cm} onChange={set("talla_cm")} placeholder="165" />
      </Field>
      <Field label="IMC (calculado)">
        <div className="flex h-[38px] items-center rounded-lg border border-dashed border-border bg-secondary/50 px-3 text-[13px] font-semibold text-primary">
          {imc ? `${imc} kg/m²` : "—"}
        </div>
      </Field>
    </div>
  );
}