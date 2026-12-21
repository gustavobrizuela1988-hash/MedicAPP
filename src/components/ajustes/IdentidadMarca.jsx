import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button, Field, TextInput } from "@/components/forms/FormField";

// Identidad de marca del centro: nombre comercial, logo y colores propios
// que se aplican a su cabecera, panel y documentos sin afectar a otros centros.
export default function IdentidadMarca({ form, set }) {
  const fileRef = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  const subir = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendo(true);
    setError("");
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: archivo });
      set("logo_url")({ target: { value: file_url } });
    } catch (err) {
      setError(err?.message || "No se pudo subir el logo.");
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  };

  const toggle = (clave) => (e) => set(clave)({ target: { value: e.target.checked } });

  return (
    <section className="surface p-5">
      <h2 className="mb-1 text-[14px] font-semibold">Marca e identidad del centro</h2>
      <p className="mb-3 text-[11.5px] text-muted-foreground">
        Se usa en la cabecera del panel y en la portada de cada documento (récipe, informe, exámenes y reposo).
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre comercial" className="sm:col-span-2" hint="Aparece como título en documentos y panel.">
          <TextInput value={form.nombre_comercial || ""} onChange={set("nombre_comercial")} placeholder="Ej: Clínica Salud Integral" />
        </Field>
        <Field label="Correo del centro">
          <TextInput value={form.correo || ""} onChange={set("correo")} placeholder="contacto@clinica.com" />
        </Field>
        <Field label="Texto de firma / sello" hint="Se imprime bajo la firma del profesional.">
          <TextInput value={form.firma_sello || ""} onChange={set("firma_sello")} placeholder="FIRMA Y SELLO" />
        </Field>

        <div className="sm:col-span-2">
          <p className="field-label mb-1.5">Temas predefinidos (1 clic)</p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { nombre: "Esmeralda Clínica", p: "#12736b", s: "#c8963e" },
              { nombre: "Azul Médico", p: "#1d4ed8", s: "#0ea5e9" },
              { nombre: "Violeta Hospital", p: "#6d28d9", s: "#ec4899" },
              { nombre: "Borgoña", p: "#9f1239", s: "#d97706" },
            ].map((t) => (
              <button
                key={t.nombre}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, color_primario: t.p, color_secundario: t.s }))}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-secondary"
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.p }} />
                {t.nombre}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <p className="field-label mb-1.5">Tema de fondo del CRM</p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "claro", nombre: "Clínico Blanco", bg: "#f8fafb" },
              { id: "menta", nombre: "Menta Suave", bg: "#eef7f4" },
              { id: "azul", nombre: "Azul Serenidad", bg: "#eff5fb" },
              { id: "marfil", nombre: "Marfil Cálido", bg: "#f9f6ef" },
              { id: "lavanda", nombre: "Lavanda Suave", bg: "#f4f1fa" },
            ].map((tf) => {
              const activo = (form.tema_fondo || "claro") === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, tema_fondo: tf.id }))}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    activo ? "border-primary bg-primary/10 text-primary" : "border-border bg-card hover:bg-secondary"
                  }`}
                >
                  <span className="h-3 w-3 rounded-full border border-border" style={{ backgroundColor: tf.bg }} />
                  {tf.nombre}
                </button>
              );
            })}
          </div>
        </div>

        <Field label="Color principal">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(form.color_primario || "") ? form.color_primario : "#12736b"}
              onChange={set("color_primario")}
              className="h-9 w-12 cursor-pointer rounded-lg border border-border bg-card p-0.5"
            />
            <TextInput value={form.color_primario || ""} onChange={set("color_primario")} placeholder="#12736b" />
          </div>
        </Field>
        <Field label="Color de acento">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(form.color_secundario || "") ? form.color_secundario : "#c8963e"}
              onChange={set("color_secundario")}
              className="h-9 w-12 cursor-pointer rounded-lg border border-border bg-card p-0.5"
            />
            <TextInput value={form.color_secundario || ""} onChange={set("color_secundario")} placeholder="#c8963e" />
          </div>
        </Field>

        <Field label="Logo del centro o médico" className="sm:col-span-2" hint="PNG o JPG con fondo transparente. Se guarda como archivo público del centro.">
          <div className="flex flex-wrap items-center gap-2">
            {form.logo_url ? (
              <img src={form.logo_url} alt="Logo del centro" className="h-12 w-12 rounded-lg border border-border bg-card object-contain p-1" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground">
                <ImagePlus className="h-4 w-4" />
              </span>
            )}
            <Button variant="outline" type="button" onClick={() => fileRef.current?.click()} disabled={subiendo}>
              {subiendo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              {subiendo ? "Subiendo…" : "Subir logo"}
            </Button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={subir} />
            <TextInput
              className="min-w-[200px] flex-1"
              value={form.logo_url || ""}
              onChange={set("logo_url")}
              placeholder="o pegue una URL https://…"
            />
          </div>
        </Field>

        <Field label="Encabezado de documentos" className="sm:col-span-2" hint="Línea adicional bajo el nombre del centro (lema, RIF, colegiatura).">
          <TextInput value={form.encabezado_documento || ""} onChange={set("encabezado_documento")} placeholder="Medicina general y especialidades" />
        </Field>

        <div className="sm:col-span-2 flex flex-wrap gap-4 rounded-xl bg-secondary/50 px-3 py-2.5">
          <label className="flex items-center gap-2 text-[12px] font-medium">
            <input type="checkbox" checked={form.mostrar_qr !== false} onChange={toggle("mostrar_qr")} />
            Incluir código QR de verificación
          </label>
          <label className="flex items-center gap-2 text-[12px] font-medium">
            <input type="checkbox" checked={form.mostrar_alergias !== false} onChange={toggle("mostrar_alergias")} />
            Resaltar alergias críticas
          </label>
        </div>
      </div>

      {error && <p className="mt-2 text-[11.5px] font-medium text-destructive">{error}</p>}
    </section>
  );
}