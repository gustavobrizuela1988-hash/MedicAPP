import { useState } from "react";
import { AlertTriangle, CalendarHeart } from "lucide-react";
import { Field, TextInput } from "@/components/forms/FormField";
import InsertarEnConsulta from "@/components/especialidades/InsertarEnConsulta";
import { calcFPP, calcSDG, fmtFecha, parseFecha, toISODate } from "@/lib/clinica";

function diasDesde(fum) {
  const inicio = parseFecha(fum);
  if (!inicio) return null;
  return Math.floor((new Date().setHours(0, 0, 0, 0) - inicio.getTime()) / 86400000);
}

export default function CalculadoraGestacion() {
  const [fum, setFum] = useState("");

  const dias = diasDesde(fum);
  const sdg = fum ? calcSDG(fum) : "";
  const fpp = fum ? calcFPP(fum) : null;

  const avisos = [];
  if (dias !== null && dias < 0) avisos.push("La FUM no puede ser una fecha futura.");
  if (dias !== null && dias > 294) avisos.push("Más de 42 semanas de gestación: verifique la FUM antes de calcular.");
  if (dias !== null && dias >= 0 && dias < 21) avisos.push("Menos de 3 semanas: la edad gestacional aún es poco fiable.");

  const texto =
    dias !== null && dias >= 0 && sdg
      ? `Edad gestacional: ${sdg} (FUM ${fmtFecha(fum)}). FPP: ${fmtFecha(fpp)}.`
      : "";

  return (
    <section className="surface p-4">
      <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold">
        <CalendarHeart className="h-4 w-4 text-primary" /> Edad gestacional y FPP
      </h3>
      <p className="mt-0.5 text-[11px] text-muted-foreground">Regla de Naegele a partir de la FUM.</p>
      <Field label="FUM (última menstruación)" className="mt-3" hint="No se aceptan fechas futuras.">
        <TextInput type="date" max={toISODate(new Date())} value={fum} onChange={(e) => setFum(e.target.value)} />
      </Field>

      {avisos.length > 0 && (
        <div className="mt-2 space-y-1">
          {avisos.map((a) => (
            <p key={a} className="flex items-start gap-1.5 text-[11px] font-medium text-destructive">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {a}
            </p>
          ))}
        </div>
      )}

      {fum && !avisos.length && (
        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-card p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Edad gestacional</p>
              <p className="mt-0.5 text-[13px] font-semibold">{sdg || "—"}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">FPP</p>
              <p className="mt-0.5 text-[13px] font-semibold">{fmtFecha(fpp)}</p>
            </div>
          </div>
          <InsertarEnConsulta texto={texto} origen="Calculadora de gestación" />
        </div>
      )}
    </section>
  );
}