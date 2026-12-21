import { useState } from "react";
import { Activity, AlertTriangle } from "lucide-react";
import { Field, TextInput } from "@/components/forms/FormField";
import InsertarEnConsulta from "@/components/especialidades/InsertarEnConsulta";
import { calcIMC } from "@/lib/clinica";

function clasificar(imc) {
  if (imc < 18.5) return { texto: "Bajo peso", clase: "text-amber-600" };
  if (imc < 25) return { texto: "Peso normal", clase: "text-primary" };
  if (imc < 30) return { texto: "Sobrepeso", clase: "text-amber-600" };
  return { texto: "Obesidad", clase: "text-destructive" };
}

const RANGO = { peso: { min: 1, max: 400 }, talla: { min: 30, max: 250 } };

export default function CalculadoraAntropometria() {
  const [peso, setPeso] = useState("");
  const [talla, setTalla] = useState("");

  const pesoNum = Number(peso);
  const tallaNum = Number(talla);

  const avisos = [];
  if (peso && (pesoNum < RANGO.peso.min || pesoNum > RANGO.peso.max)) {
    avisos.push(`Peso fuera de rango (${RANGO.peso.min}–${RANGO.peso.max} kg).`);
  }
  if (talla && (tallaNum < RANGO.talla.min || tallaNum > RANGO.talla.max)) {
    avisos.push(`Talla fuera de rango (${RANGO.talla.min}–${RANGO.talla.max} cm): verifique si la ingresó en centímetros.`);
  }

  const valido = Boolean(peso && talla) && avisos.length === 0;
  const imc = valido ? calcIMC(peso, talla) : null;
  const superficie = valido ? Math.round(Math.sqrt((pesoNum * tallaNum) / 3600) * 100) / 100 : null;
  const clasif = imc ? clasificar(imc) : null;

  const texto =
    imc && clasif
      ? `Antropometría: IMC ${imc} kg/m² (${clasif.texto}) · Superficie corporal ${superficie} m² (Mosteller). Peso ${pesoNum} kg, talla ${tallaNum} cm.`
      : "";

  return (
    <section className="surface p-4">
      <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
        <Activity className="h-4 w-4 text-primary" /> IMC y superficie corporal
      </h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label="Peso (kg)">
          <TextInput type="number" step="0.1" min="0" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="70" />
        </Field>
        <Field label="Talla (cm)">
          <TextInput type="number" min="0" value={talla} onChange={(e) => setTalla(e.target.value)} placeholder="170" />
        </Field>
      </div>

      {avisos.length > 0 && (
        <div className="mt-2 space-y-1">
          {avisos.map((a) => (
            <p key={a} className="flex items-start gap-1.5 text-[11px] font-medium text-destructive">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {a}
            </p>
          ))}
        </div>
      )}

      {!peso || !talla ? (
        <p className="mt-2 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
          Ingrese peso y talla para calcular el IMC y la superficie corporal.
        </p>
      ) : null}

      {imc && (
        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-card p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">IMC</p>
              <p className="mt-0.5 text-[13px] font-semibold">{imc} kg/m²</p>
              <p className={`text-[10.5px] font-semibold ${clasif.clase}`}>{clasif.texto}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Superficie corporal</p>
              <p className="mt-0.5 text-[13px] font-semibold">{superficie} m²</p>
              <p className="text-[10px] text-muted-foreground">Mosteller</p>
            </div>
          </div>
          <InsertarEnConsulta texto={texto} origen="Calculadora antropométrica" />
        </div>
      )}
    </section>
  );
}