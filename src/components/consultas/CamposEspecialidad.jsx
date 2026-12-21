import { Field, TextArea, TextInput, Select } from "@/components/forms/FormField";
import { calcFPP, calcSDG, fmtFecha } from "@/lib/clinica";

export default function CamposEspecialidad({ especialidad, form, set, plantilla = [] }) {
  const nombre = String(especialidad || "").toLowerCase();
  const esGineco = nombre.includes("gineco") || nombre.includes("obstet");
  const esPodo = nombre.includes("podolog");
  const esOdonto = nombre.includes("odontolog");
  const esPedia = nombre.includes("pediatr");

  const fpp = form.fum ? calcFPP(form.fum) : null;
  const sdg = form.fum ? calcSDG(form.fum) : "";
  const setCustom = (clave, valor) =>
    set("campos_custom")({ target: { value: { ...(form.campos_custom || {}), [clave]: valor } } });

  return (
    <div className="space-y-4">
      {esGineco && (
        <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Ginecología / Gineco-Obstetricia</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="FUM">
              <TextInput type="date" value={form.fum || ""} onChange={set("fum")} />
            </Field>
            <Field label="FPP (calculada)">
              <div className="flex h-[38px] items-center rounded-lg border border-dashed border-border bg-card px-3 text-[13px] font-semibold text-primary">
                {fpp ? fmtFecha(fpp) : "—"}
              </div>
            </Field>
            <Field label="SDG (calculada)">
              <div className="flex h-[38px] items-center rounded-lg border border-dashed border-border bg-card px-3 text-[13px] font-semibold text-primary">
                {sdg || "—"}
              </div>
            </Field>
            <Field label="Fórmula obstétrica (G/P/A/C)">
              <TextInput value={form.formula_obstetrica} onChange={set("formula_obstetrica")} placeholder="2/1/0/2" />
            </Field>
            <Field label="Hallazgos ecográficos" className="sm:col-span-2">
              <TextArea rows={2} value={form.hallazgos_ecograficos} onChange={set("hallazgos_ecograficos")} />
            </Field>
            <Field label="Hallazgos citológicos" className="sm:col-span-2">
              <TextArea rows={2} value={form.hallazgos_citologicos} onChange={set("hallazgos_citologicos")} />
            </Field>
          </div>
        </div>
      )}

      {esPodo && (
        <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Podología</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Pie afectado">
              <Select value={form.pie_afectado} onChange={set("pie_afectado")}>
                {["Derecho", "Izquierdo", "Ambos"].map((o) => <option key={o}>{o}</option>)}
              </Select>
            </Field>
            <Field label="Nivel de riesgo podológico">
              <Select value={form.riesgo_podologico} onChange={set("riesgo_podologico")}>
                {["Bajo", "Moderado", "Alto"].map((o) => <option key={o}>{o}</option>)}
              </Select>
            </Field>
            <Field label="Hallazgos ungueales">
              <TextInput value={form.hallazgos_ungueales} onChange={set("hallazgos_ungueales")} placeholder="Onicocriptosis…" />
            </Field>
            <Field label="Hallazgos dérmicos">
              <TextInput value={form.hallazgos_dermicos} onChange={set("hallazgos_dermicos")} placeholder="Hiperqueratosis…" />
            </Field>
            <Field label="Hallazgos biomecánicos" className="sm:col-span-2">
              <TextInput value={form.hallazgos_biomecanicos} onChange={set("hallazgos_biomecanicos")} placeholder="Pie plano, alteración de la marcha…" />
            </Field>
          </div>
        </div>
      )}

      {esOdonto && (
        <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Odontología</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Pieza dental">
              <TextInput value={form.pieza_dental} onChange={set("pieza_dental")} placeholder="36" />
            </Field>
            <Field label="Diagnóstico periodontal">
              <TextInput value={form.diagnostico_periodontal} onChange={set("diagnostico_periodontal")} />
            </Field>
            <Field label="Diagnóstico endodóntico">
              <TextInput value={form.diagnostico_endodontico} onChange={set("diagnostico_endodontico")} />
            </Field>
            <Field label="Procedimiento realizado">
              <TextInput value={form.procedimiento_realizado} onChange={set("procedimiento_realizado")} />
            </Field>
          </div>
        </div>
      )}

      {esPedia && (
        <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Pediatría</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Perímetro cefálico (cm)">
              <TextInput type="number" step="0.1" value={form.perimetro_cefalico} onChange={set("perimetro_cefalico")} />
            </Field>
            <Field label="Percentil / curva">
              <TextInput value={form.percentil} onChange={set("percentil")} placeholder="P50 peso/edad" />
            </Field>
            <Field label="Estado de vacunación">
              <TextInput value={form.estado_vacunacion} onChange={set("estado_vacunacion")} placeholder="Esquema completo" />
            </Field>
            <Field label="Representante / tutor">
              <TextInput value={form.representante} onChange={set("representante")} />
            </Field>
          </div>
        </div>
      )}

      {plantilla.length > 0 && (
        <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Campos de la plantilla</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {plantilla.map((campo) => (
              <Field key={campo.clave} label={campo.etiqueta}>
                {campo.tipo === "seleccion" ? (
                  <Select
                    value={form.campos_custom?.[campo.clave] || ""}
                    onChange={(e) => setCustom(campo.clave, e.target.value)}
                  >
                    <option value="">Seleccione…</option>
                    {campo.opciones.map((o) => <option key={o}>{o}</option>)}
                  </Select>
                ) : campo.tipo === "numero" ? (
                  <TextInput
                    type="number"
                    value={form.campos_custom?.[campo.clave] || ""}
                    onChange={(e) => setCustom(campo.clave, e.target.value)}
                  />
                ) : (
                  <TextInput
                    value={form.campos_custom?.[campo.clave] || ""}
                    onChange={(e) => setCustom(campo.clave, e.target.value)}
                  />
                )}
              </Field>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}