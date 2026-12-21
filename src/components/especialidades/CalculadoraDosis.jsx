import { useMemo, useState } from "react";
import { AlertTriangle, Calculator } from "lucide-react";
import { Field, Select, TextInput } from "@/components/forms/FormField";
import InsertarEnConsulta from "@/components/especialidades/InsertarEnConsulta";
import { MEDICAMENTOS_PEDIATRICOS, calcularDosis, estimarPeso, redondear } from "@/lib/herramientasEspecialidad";

function Dato({ label, value }) {
  return (
    <div className="rounded-lg border border-border bg-card p-2.5">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[12.5px] font-semibold text-foreground">{value}</p>
    </div>
  );
}

const RANGO_PESO = { min: 0.5, max: 120 };
const RANGO_EDAD = { min: 0, max: 216 };

export default function CalculadoraDosis() {
  const [medId, setMedId] = useState(MEDICAMENTOS_PEDIATRICOS[0].id);
  const [peso, setPeso] = useState("");
  const [edadMeses, setEdadMeses] = useState("");

  const med = MEDICAMENTOS_PEDIATRICOS.find((m) => m.id === medId) || MEDICAMENTOS_PEDIATRICOS[0];
  const pesoNum = Number(peso);
  const edadNum = Number(edadMeses);
  const sugerido = estimarPeso(edadMeses);

  const avisos = useMemo(() => {
    const lista = [];
    if (peso && (pesoNum < RANGO_PESO.min || pesoNum > RANGO_PESO.max)) {
      lista.push(`Peso fuera del rango pediátrico (${RANGO_PESO.min}–${RANGO_PESO.max} kg). Verifique la unidad.`);
    }
    if (edadMeses && (edadNum < RANGO_EDAD.min || edadNum > RANGO_EDAD.max)) {
      lista.push("La edad supera el rango pediátrico (0 a 216 meses): use la calculadora de adulto.");
    }
    return lista;
  }, [peso, pesoNum, edadMeses, edadNum]);

  const valido = Boolean(peso) && avisos.length === 0;
  const res = useMemo(() => (valido ? calcularDosis(med, peso, edadMeses) : null), [valido, med, peso, edadMeses]);

  const texto =
    res &&
    `Dosis pediátrica — ${med.nombre} (${med.presentacion}): ${redondear(res.mgMin)}–${redondear(res.mgMax)} mg ` +
      `(${redondear(res.mlMin, 2)}–${redondear(res.mlMax, 2)} ml) ${med.intervaloTexto}. ` +
      `Peso ${redondear(pesoNum)} kg${edadMeses ? `, ${edadNum} meses` : ""}. ` +
      `Total/día ${redondear(res.mgDia)} mg (${redondear(res.mlDia, 2)} ml).`;

  return (
    <section className="surface p-4">
      <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold">
        <Calculator className="h-4 w-4 text-primary" /> Dosis pediátrica por peso y edad
      </h3>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Miligramos y mililitros por toma, con topes de seguridad.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Medicamento" className="sm:col-span-2">
          <Select value={medId} onChange={(e) => setMedId(e.target.value)}>
            {MEDICAMENTOS_PEDIATRICOS.map((m) => (
              <option key={m.id} value={m.id}>{m.nombre}</option>
            ))}
          </Select>
        </Field>
        <Field label="Peso (kg)">
          <TextInput type="number" step="0.1" min="0" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="12.5" />
        </Field>
        <Field label="Edad (meses)">
          <TextInput type="number" min="0" value={edadMeses} onChange={(e) => setEdadMeses(e.target.value)} placeholder="18" />
        </Field>
      </div>

      <p className="mt-2 text-[11px] text-muted-foreground">{med.presentacion}</p>

      {sugerido && !peso && (
        <button
          onClick={() => setPeso(String(sugerido))}
          className="mt-1.5 text-[11.5px] font-semibold text-primary hover:underline"
        >
          Usar peso estimado para la edad: {sugerido} kg
        </button>
      )}

      {!peso && (
        <p className="mt-2 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
          Falta el peso: ingréselo o use el peso estimado por edad para calcular la dosis.
        </p>
      )}

      {avisos.length > 0 && (
        <div className="mt-2 space-y-1">
          {avisos.map((a) => (
            <p key={a} className="flex items-start gap-1.5 text-[11px] font-medium text-destructive">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {a}
            </p>
          ))}
        </div>
      )}

      {res && (
        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3">
          <div className="grid grid-cols-2 gap-2">
            <Dato label="Por toma" value={`${redondear(res.mgMin)} – ${redondear(res.mgMax)} mg`} />
            <Dato label="Volumen por toma" value={`${redondear(res.mlMin, 2)} – ${redondear(res.mlMax, 2)} ml`} />
            <Dato label="Frecuencia" value={med.intervaloTexto} />
            <Dato label="Total del día" value={`${redondear(res.mgDia)} mg · ${redondear(res.mlDia, 2)} ml`} />
          </div>
          {res.alertas.length > 0 && (
            <div className="mt-2.5 space-y-1">
              {res.alertas.map((a) => (
                <p key={a} className="flex items-start gap-1.5 text-[11px] font-medium text-destructive">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {a}
                </p>
              ))}
            </div>
          )}
          <InsertarEnConsulta texto={texto} origen="Calculadora de dosis" />
        </div>
      )}

      <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
        Verifique siempre la dosis con la ficha técnica y el estado clínico del paciente.
      </p>
    </section>
  );
}