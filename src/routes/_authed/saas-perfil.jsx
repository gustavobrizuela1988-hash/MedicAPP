import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, CheckCircle2, HelpCircle, ImagePlus, Mail, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
const invalidarSaas = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("medicapp:saas-cambio"));
};
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";

export const Route = createFileRoute("/_authed/saas-perfil")({ component: SaasPerfil });

const REGIONES = ["Venezuela", "América Latina", "EE. UU. y Canadá", "Europa", "Otros mercados"];
const CODIGOS_PAIS = ["+58", "+1", "+57", "+34", "+52", "+54", "+56", "+51"];

const DEFAULT_SAAS = {
  logo_claro: "",
  logo_oscuro: "",
  favicon_url: "",
  nombre_comercial: "MedicApp SaaS",
  tipo_empresa: "Software / SaaS",
  sector: "Salud Digital",
  tipo_registro: "RIF Jurídico",
  numero_registro: "J-50192837-4",
  en_proceso_registro: false,
  regiones: ["Venezuela", "América Latina"],
  representante: "Gustavo Brizuela",
  cargo: "Founder & CEO",
  correo_corporativo: "admin@medicapp.local",
  correo_soporte: "soporte@medicapp.local",
  codigo_pais: "+58",
  telefono: "414-0000000",
  direccion_fiscal: "Caracas, Venezuela",
  reglas: {
    aplicar_branding_correos: true,
    fusionar_leads_meta: true,
    zona_horaria_caracas: true,
    deteccion_bots: true,
    verificar_correo_clinica: false,
    aviso_privacidad: true,
  },
  texto_privacidad: "Este correo fue enviado por MedicApp SaaS. Si no desea recibir más comunicaciones comerciales, puede darse de baja aquí.",
};

function TooltipInfo({ texto }) {
  return (
    <span title={texto} className="inline-flex cursor-help text-muted-foreground hover:text-blue-600">
      <HelpCircle className="h-3.5 w-3.5" />
    </span>
  );
}

function DropLogo({ label, value, onChange, hint }) {
  const ref = useRef(null);
  const leerArchivo = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  return (
    <div>
      <p className="field-label mb-1">{label}</p>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          leerArchivo(e.dataTransfer.files?.[0]);
        }}
        onClick={() => ref.current?.click()}
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-secondary/25 p-3 transition-colors hover:border-blue-500 hover:bg-blue-50/40"
      >
        {value ? (
          <img src={value} alt={label} className="h-11 w-11 rounded-lg border border-border bg-white object-contain p-1" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
            <ImagePlus className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-foreground">Arrastra una imagen o haz clic para subir</p>
          <p className="text-[10.5px] text-muted-foreground">{hint || "PNG, JPG o SVG"}</p>
        </div>
        <Upload className="h-4 w-4 shrink-0 text-blue-600" />
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => leerArchivo(e.target.files?.[0])} />
      </div>
    </div>
  );
}

function SaasPerfil() {
  const [form, setForm] = useState(DEFAULT_SAAS);
  const [registroId, setRegistroId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState("");
  const [editandoPrivacidad, setEditandoPrivacidad] = useState(false);

  useEffect(() => {
    base44.entities.ConfiguracionSaas.list({ limit: 1 })
      .then((page) => {
        const item = (page?.items || [])[0];
        if (item) {
          setRegistroId(item.id);
          setForm({ ...DEFAULT_SAAS, ...item, reglas: { ...DEFAULT_SAAS.reglas, ...(item.reglas || {}) } });
        }
      })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const toggleRegion = (reg) =>
    setForm((f) => ({
      ...f,
      regiones: f.regiones.includes(reg) ? f.regiones.filter((r) => r !== reg) : [...f.regiones, reg],
    }));

  const toggleRegla = (key) =>
    setForm((f) => ({ ...f, reglas: { ...f.reglas, [key]: !f.reglas[key] } }));

  const guardar = async (seccion) => {
    setGuardando(seccion);
    try {
      const payload = { ...form };
      delete payload.id;
      if (registroId) {
        await base44.entities.ConfiguracionSaas.update(registroId, payload);
      } else {
        const creado = await base44.entities.ConfiguracionSaas.create(payload);
        setRegistroId(creado.id);
      }
      invalidarSaas();
      toast.success("Información de la plataforma SaaS actualizada.");
    } catch (err) {
      toast.error(err?.message || "No se pudo guardar la configuración.");
    } finally {
      setGuardando("");
    }
  };

  if (cargando) {
    return <div className="h-64 animate-pulse rounded-2xl bg-secondary/60" />;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administración Global de la Plataforma"
        title="Perfil de Empresa / Administrador SaaS"
        description="Configura la identidad comercial y legal de tu plataforma SaaS sin interferir con el membrete médico de cada clínica cliente."
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {/* Tarjeta 1 (Izquierda): Identidad de la Plataforma y Datos de la Empresa */}
        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card">
          <h2 className="mb-1 flex items-center gap-2 text-[15px] font-semibold">
            <Building2 className="h-4 w-4 text-blue-600" /> Identidad de la Plataforma y Datos de la Empresa
          </h2>
          <p className="mb-4 text-[12px] text-muted-foreground">
            Branding oficial de tu herramienta SaaS para facturación, correos y enlaces de onboarding.
          </p>

          <div className="space-y-3.5">
            <DropLogo
              label="Logo principal (versión clara)"
              value={form.logo_claro}
              onChange={(v) => setForm((f) => ({ ...f, logo_claro: v }))}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <DropLogo
                label="Versión oscura (opcional)"
                value={form.logo_oscuro}
                onChange={(v) => setForm((f) => ({ ...f, logo_oscuro: v }))}
                hint="PNG/SVG transparente"
              />
              <DropLogo
                label="Favicon / Isotipo"
                value={form.favicon_url}
                onChange={(v) => setForm((f) => ({ ...f, favicon_url: v }))}
                hint="Ícono cuadrado 64×64"
              />
            </div>

            <Field label="Nombre comercial de la plataforma / SaaS">
              <TextInput value={form.nombre_comercial} onChange={set("nombre_comercial")} placeholder="MedicApp SaaS" />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tipo de empresa">
                <Select value={form.tipo_empresa} onChange={set("tipo_empresa")}>
                  {["Software / SaaS", "Healthtech", "Agencia / Consultora", "Holding"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Sector">
                <Select value={form.sector} onChange={set("sector")}>
                  {["Salud Digital", "CRM / Automatización", "Servicios B2B"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tipo de registro fiscal">
                <Select value={form.tipo_registro} onChange={set("tipo_registro")}>
                  {["RIF Jurídico", "NIT", "EIN", "RFC", "Registro Mercantil"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Número de registro / RIF">
                <TextInput
                  value={form.numero_registro}
                  onChange={set("numero_registro")}
                  disabled={form.en_proceso_registro}
                  placeholder="J-50192837-4"
                />
              </Field>
            </div>

            <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <input
                type="checkbox"
                checked={form.en_proceso_registro}
                onChange={(e) => setForm((f) => ({ ...f, en_proceso_registro: e.target.checked }))}
              />
              Empresa en proceso de registro
            </label>

            <div>
              <p className="field-label mb-1.5">Regiones de operación</p>
              <div className="flex flex-wrap gap-2">
                {REGIONES.map((reg) => (
                  <label key={reg} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[11.5px]">
                    <input
                      type="checkbox"
                      checked={form.regiones.includes(reg)}
                      onChange={() => toggleRegion(reg)}
                    />
                    {reg}
                  </label>
                ))}
              </div>
            </div>

            <Button
              type="button"
              onClick={() => guardar("identidad")}
              disabled={guardando === "identidad"}
              className="w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {guardando === "identidad" ? "Actualizando…" : "Actualizar información"}
            </Button>
          </div>
        </section>

        <div className="space-y-5">
          {/* Tarjeta 2 (Derecha arriba): Contacto del Administrador y Soporte SaaS */}
          <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card">
            <h2 className="mb-1 flex items-center gap-2 text-[15px] font-semibold">
              <Mail className="h-4 w-4 text-blue-600" /> Contacto del Administrador y Soporte SaaS
            </h2>
            <p className="mb-4 text-[12px] text-muted-foreground">
              Datos del dueño de la plataforma y canales oficiales para onboarding de médicos.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Representante / Fundador">
                <TextInput value={form.representante} onChange={set("representante")} />
              </Field>
              <Field label="Cargo / Puesto">
                <TextInput value={form.cargo} onChange={set("cargo")} placeholder="Founder, CEO..." />
              </Field>
              <Field label="Correo corporativo admin">
                <TextInput type="email" value={form.correo_corporativo} onChange={set("correo_corporativo")} />
              </Field>
              <Field label="Correo soporte / onboarding">
                <TextInput type="email" value={form.correo_soporte} onChange={set("correo_soporte")} />
              </Field>
              <Field label="Teléfono / WhatsApp comercial" className="sm:col-span-2">
                <div className="flex gap-2">
                  <Select className="w-[92px]" value={form.codigo_pais} onChange={set("codigo_pais")}>
                    {CODIGOS_PAIS.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                  <TextInput className="flex-1" value={form.telefono} onChange={set("telefono")} placeholder="414-0000000" />
                </div>
              </Field>
              <Field label="Dirección fiscal o sede operativa (opcional)" className="sm:col-span-2">
                <TextInput value={form.direccion_fiscal} onChange={set("direccion_fiscal")} />
              </Field>
            </div>

            <Button
              type="button"
              onClick={() => guardar("contacto")}
              disabled={guardando === "contacto"}
              className="mt-4 w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {guardando === "contacto" ? "Actualizando…" : "Actualizar información"}
            </Button>
          </section>

          {/* Tarjeta 3 (Derecha abajo): General / Reglas del Sistema SaaS */}
          <section className="rounded-2xl border border-border bg-white p-6 shadow-sm dark:bg-card">
            <h2 className="mb-1 flex items-center gap-2 text-[15px] font-semibold">
              <ShieldCheck className="h-4 w-4 text-blue-600" /> General / Reglas del Sistema SaaS
            </h2>
            <p className="mb-4 text-[12px] text-muted-foreground">
              Reglas globales aplicadas al onboarding, formularios y comunicaciones comerciales.
            </p>

            <div className="space-y-3 text-[12.5px]">
              {[
                {
                  key: "aplicar_branding_correos",
                  label: "Aplicar logo y nombre de la herramienta en correos transaccionales, facturas y enlaces de onboarding.",
                  tip: "Nunca reemplaza el membrete médico de los PDF de tus clínicas clientes.",
                },
                {
                  key: "fusionar_leads_meta",
                  label: "Fusionar leads duplicados de Meta Ads / formularios cuando coincida teléfono o correo.",
                  tip: "Evita duplicados en tu Pipeline de Ventas.",
                },
                {
                  key: "zona_horaria_caracas",
                  label: "Fijar zona horaria por defecto para demos y agenda comercial (America/Caracas, UTC-4).",
                  tip: "Estandariza horarios de demos R1.",
                },
                {
                  key: "deteccion_bots",
                  label: "Detección de bots en formularios de captación de médicos.",
                  tip: "Filtra envíos automatizados en landing pages.",
                },
                {
                  key: "verificar_correo_clinica",
                  label: "Requerir verificación de correo al crear la cuenta de una nueva clínica.",
                  tip: "Asegura correos válidos durante el alta.",
                },
              ].map((item) => (
                <label key={item.key} className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={Boolean(form.reglas[item.key])}
                    onChange={() => toggleRegla(item.key)}
                    className="mt-0.5"
                  />
                  <span className="flex-1 leading-snug">{item.label}</span>
                  <TooltipInfo texto={item.tip} />
                </label>
              ))}

              <div className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={Boolean(form.reglas.aviso_privacidad)}
                    onChange={() => toggleRegla("aviso_privacidad")}
                    className="mt-0.5"
                  />
                  <span className="flex-1 leading-snug">
                    Incluir aviso de privacidad y baja en correos comerciales.
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditandoPrivacidad((v) => !v)}
                    className="text-[11.5px] font-semibold text-blue-600 hover:underline"
                  >
                    {editandoPrivacidad ? "Ocultar" : "Personalizar"}
                  </button>
                </div>
                {editandoPrivacidad && (
                  <TextArea
                    rows={2}
                    value={form.texto_privacidad}
                    onChange={set("texto_privacidad")}
                  />
                )}
              </div>
            </div>

            <Button
              type="button"
              onClick={() => guardar("reglas")}
              disabled={guardando === "reglas"}
              className="mt-4 w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {guardando === "reglas" ? "Guardando reglas…" : "Guardar reglas SaaS"}
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
