import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, HelpCircle, ImagePlus, MapPin, ShieldCheck, Stethoscope, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { catalogo, invalidarCatalogo } from "@/lib/catalogo";
import { conCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";

export const Route = createFileRoute("/_authed/perfil-consultorio")({ component: PerfilConsultorio });

const ESTADOS_VE = [
  "Distrito Capital", "Miranda", "Carabobo", "Aragua", "Zulia", "Lara", "Anzoátegui",
  "Bolívar", "Táchira", "Mérida", "Falcón", "Monagas", "Nueva Esparta", "Sucre",
  "Portuguesa", "Barinas", "Guárico", "Trujillo", "Yaracuy", "Apure", "Cojedes",
  "Delta Amacuro", "Amazonas", "La Guaira",
];

const VACIO = {
  logo_url: "",
  firma_digital_url: "",
  sello_url: "",
  tipo_ejercicio: "Consultorio Independiente",
  especialidad_principal: "Pediatría y Puericultura",
  subespecialidad: "",
  tipo_rif: "RIF Personal V/E",
  rif: "",
  mpps: "",
  colegio_estado: "Distrito Capital",
  colegio_num: "",
  permiso_sanitario: "",
  sin_permiso_sanitario: false,
  nombre_centro: "",
  correo: "",
  codigo_pais: "+58",
  telefono: "",
  estado_ve: "Distrito Capital",
  ciudad: "",
  direccion: "",
  horario: "Lunes a Viernes · 8:00 am – 5:00 pm",
  prefs: {
    fusionar_whatsapp: true,
    zona_horaria_ve: true,
    membrete_pdf_auto: true,
    respuesta_fuera_horario: false,
    verificar_email_rep: true,
    pie_legal_pdf: true,
  },
  texto_pie_legal: "Documento clínico confidencial emitido bajo secreto profesional médico (Ley del Ejercicio de la Medicina).",
};

function DropImagen({ label, value, onChange, hint }) {
  const ref = useRef(null);
  const leer = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => onChange(String(r.result || ""));
    r.readAsDataURL(file);
  };
  return (
    <div>
      <p className="field-label mb-1">{label}</p>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); leer(e.dataTransfer.files?.[0]); }}
        onClick={() => ref.current?.click()}
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-secondary/25 p-3 hover:border-blue-500 hover:bg-blue-50/40"
      >
        {value ? (
          <img src={value} alt={label} className="h-11 w-11 rounded-lg border border-border bg-white object-contain p-1" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
            <ImagePlus className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium">Arrastra o haz clic para cargar</p>
          <p className="text-[10.5px] text-muted-foreground">{hint || "PNG, JPG o SVG"}</p>
        </div>
        <Upload className="h-4 w-4 shrink-0 text-blue-600" />
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => leer(e.target.files?.[0])} />
      </div>
    </div>
  );
}

function PerfilConsultorio() {
  const [form, setForm] = useState(VACIO);
  const [registroId, setRegistroId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState("");
  const [editPie, setEditPie] = useState(false);

  useEffect(() => {
    catalogo.configuracion()
      .then((cfg) => {
        if (cfg) {
          setRegistroId(cfg.id);
          setForm({ ...VACIO, ...cfg, prefs: { ...VACIO.prefs, ...(cfg.prefs || {}) } });
        }
      })
      .finally(() => setCargando(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const togglePref = (k) => setForm((f) => ({ ...f, prefs: { ...f.prefs, [k]: !f.prefs[k] } }));

  const guardar = async (sec) => {
    setGuardando(sec);
    try {
      const payload = await conCentro({
        ...form,
        clave: "principal",
        nombre_comercial: form.nombre_centro || form.nombre_comercial,
      });
      if (registroId) {
        await base44.entities.Configuracion.update(registroId, payload);
      } else {
        const creado = await base44.entities.Configuracion.create(payload);
        setRegistroId(creado.id);
      }
      invalidarCatalogo();
      window.dispatchEvent(new Event("medicapp:centro-cambio"));
      toast.success("Perfil del consultorio actualizado y aplicado a tus PDFs.");
    } finally {
      setGuardando("");
    }
  };

  if (cargando) return <div className="h-64 animate-pulse rounded-2xl bg-secondary/60" />;

  return (
    <div>
      <PageHeader
        eyebrow="Identidad Médica y Legal · Venezuela"
        title="Perfil del Consultorio / Médico"
        description="Configura tu logo, firma, sello, MPPS, Colegio de Médicos y ubicación para autocompletar tus récipes, informes y reposos en PDF."
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {/* Tarjeta 1 (Izquierda): Identidad y Datos Profesionales / Sanitarios */}
        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card space-y-3.5">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <Stethoscope className="h-4 w-4 text-blue-600" /> Identidad y Datos Profesionales / Sanitarios
          </h2>

          <DropImagen label="Logo del consultorio o clínica" value={form.logo_url} onChange={(v) => setForm((f) => ({ ...f, logo_url: v }))} />

          <div className="grid gap-3 sm:grid-cols-2">
            <DropImagen label="Firma Digital (opcional)" value={form.firma_digital_url} onChange={(v) => setForm((f) => ({ ...f, firma_digital_url: v }))} hint="Para incrustar en PDF" />
            <DropImagen label="Sello Húmedo (opcional)" value={form.sello_url} onChange={(v) => setForm((f) => ({ ...f, sello_url: v }))} hint="PNG transparente" />
          </div>

          <Field label="Tipo de ejercicio">
            <Select value={form.tipo_ejercicio} onChange={set("tipo_ejercicio")}>
              {["Consultorio Independiente", "Clínica Privada", "Centro Pediátrico", "Unidad Médica"].map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Especialidad principal">
              <TextInput value={form.especialidad_principal} onChange={set("especialidad_principal")} placeholder="Pediatría y Puericultura" />
            </Field>
            <Field label="Subespecialidad (opcional)">
              <TextInput value={form.subespecialidad} onChange={set("subespecialidad")} placeholder="Neonatología..." />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo de documento fiscal">
              <Select value={form.tipo_rif} onChange={set("tipo_rif")}>
                {["RIF Personal V/E", "RIF Jurídico J", "Cédula de Identidad"].map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Número de RIF / Registro">
              <TextInput value={form.rif} onChange={set("rif")} placeholder="V-18456321-0" />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="N° de Registro MPPS">
              <TextInput value={form.mpps} onChange={set("mpps")} placeholder="MPPS 108245" />
            </Field>
            <Field label="Colegio de Médicos (Estado)">
              <Select value={form.colegio_estado} onChange={set("colegio_estado")}>
                {ESTADOS_VE.map((e) => <option key={e}>CM {e}</option>)}
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="N° Inscripción Colegio Médicos">
              <TextInput value={form.colegio_num} onChange={set("colegio_num")} placeholder="CM-24591" />
            </Field>
            <Field label="N° Permiso Sanitario">
              <TextInput value={form.permiso_sanitario} onChange={set("permiso_sanitario")} disabled={form.sin_permiso_sanitario} placeholder="PS-00123" />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <input type="checkbox" checked={form.sin_permiso_sanitario} onChange={(e) => setForm((f) => ({ ...f, sin_permiso_sanitario: e.target.checked }))} />
            Mi consultorio aún no posee permiso sanitario / en trámite
          </label>

          <Button type="button" onClick={() => guardar("identidad")} disabled={guardando === "identidad"} className="w-full bg-blue-600 text-white hover:bg-blue-700">
            <CheckCircle2 className="h-4 w-4" /> {guardando === "identidad" ? "Actualizando…" : "Actualizar información"}
          </Button>
        </section>

        <div className="space-y-5">
          {/* Tarjeta 2 (Derecha arriba): Contacto y Ubicación */}
          <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card space-y-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <MapPin className="h-4 w-4 text-blue-600" /> Contacto y Ubicación del Consultorio
            </h2>

            <Field label="Nombre público del médico o centro (Membrete)">
              <TextInput value={form.nombre_centro} onChange={set("nombre_centro")} placeholder="Centro Pediátrico Crecer / Dra. Salcedo" />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Correo electrónico">
                <TextInput type="email" value={form.correo} onChange={set("correo")} placeholder="citas@consultorio.com" />
              </Field>
              <Field label="Teléfono / WhatsApp">
                <div className="flex gap-1.5">
                  <TextInput className="w-[70px]" value={form.codigo_pais} onChange={set("codigo_pais")} />
                  <TextInput className="flex-1" value={form.telefono} onChange={set("telefono")} placeholder="414-0000000" />
                </div>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Estado (Venezuela)">
                <Select value={form.estado_ve} onChange={set("estado_ve")}>
                  {ESTADOS_VE.map((e) => <option key={e}>{e}</option>)}
                </Select>
              </Field>
              <Field label="Municipio / Ciudad">
                <TextInput value={form.ciudad} onChange={set("ciudad")} placeholder="Valencia / Chacao" />
              </Field>
            </div>

            <Field label="Dirección completa (clínica, piso, consultorio, referencia)">
              <TextArea rows={2} value={form.direccion} onChange={set("direccion")} />
            </Field>

            <Field label="Horario de atención sugerido">
              <TextInput value={form.horario} onChange={set("horario")} />
            </Field>

            <Button type="button" onClick={() => guardar("ubicacion")} disabled={guardando === "ubicacion"} className="w-full bg-blue-600 text-white hover:bg-blue-700">
              <CheckCircle2 className="h-4 w-4" /> {guardando === "ubicacion" ? "Actualizando…" : "Actualizar información"}
            </Button>
          </section>

          {/* Tarjeta 3 (Derecha abajo): Preferencias Generales y Automatización */}
          <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card space-y-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <ShieldCheck className="h-4 w-4 text-blue-600" /> Preferencias Generales y Automatización
            </h2>

            <div className="space-y-2.5 text-[12.5px]">
              {[
                { key: "fusionar_whatsapp", label: "Fusionar contactos de WhatsApp automáticamente si coinciden con un representante existente." },
                { key: "zona_horaria_ve", label: "Fijar zona horaria en Venezuela (America/Caracas, UTC-4) para citas y mensajes." },
                { key: "membrete_pdf_auto", label: "Mostrar automáticamente membrete, logo, MPPS y Colegio de Médicos en todos los PDFs." },
                { key: "respuesta_fuera_horario", label: "Detección automática de mensajes fuera de horario para enviar respuesta automática." },
                { key: "verificar_email_rep", label: "Verificar correo electrónico del representante antes de enviar informes médicos por email." },
              ].map((p) => (
                <label key={p.key} className="flex items-start gap-2.5">
                  <input type="checkbox" checked={Boolean(form.prefs[p.key])} onChange={() => togglePref(p.key)} className="mt-0.5" />
                  <span className="flex-1 leading-snug">{p.label}</span>
                  <span title={p.label} className="text-muted-foreground"><HelpCircle className="h-3.5 w-3.5" /></span>
                </label>
              ))}

              <div className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <input type="checkbox" checked={Boolean(form.prefs.pie_legal_pdf)} onChange={() => togglePref("pie_legal_pdf")} className="mt-0.5" />
                  <span className="flex-1 leading-snug">Incluir pie de página legal de confidencialidad en informes y reposos emitidos.</span>
                  <button type="button" onClick={() => setEditPie((v) => !v)} className="text-[11.5px] font-semibold text-blue-600 hover:underline">
                    {editPie ? "Ocultar" : "Personalizar"}
                  </button>
                </div>
                {editPie && <TextArea rows={2} value={form.texto_pie_legal} onChange={set("texto_pie_legal")} />}
              </div>
            </div>

            <Button type="button" onClick={() => guardar("prefs")} disabled={guardando === "prefs"} className="w-full bg-blue-600 text-white hover:bg-blue-700">
              <CheckCircle2 className="h-4 w-4" /> {guardando === "prefs" ? "Guardando…" : "Guardar preferencias"}
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
