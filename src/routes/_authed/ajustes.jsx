import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, ExternalLink, KeyRound, Save, Upload, ShieldCheck, UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { catalogo, invalidarCatalogo } from "@/lib/catalogo";
import PageHeader from "@/components/PageHeader";
import IdentidadMarca from "@/components/ajustes/IdentidadMarca";
import RespaldoDatos from "@/components/ajustes/RespaldoDatos";
import { Button, Field, TextArea, TextInput } from "@/components/forms/FormField";
import { PLANTILLA_WHATSAPP_DEFAULT, renderPlantilla } from "@/lib/clinica";
import { centroIdActual, conCentro } from "@/lib/centroActual";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/ajustes")({ component: Ajustes });

const VACIO = {
  nombre_centro: "",
  nombre_comercial: "",
  responsable_nombre: "",
  rif: "",
  telefono: "",
  correo: "",
  instagram: "",
  direccion: "",
  logo_url: "",
  color_primario: "",
  color_secundario: "",
  firma_sello: "",
  encabezado_documento: "",
  mostrar_qr: true,
  mostrar_alergias: true,
  plantilla_whatsapp: PLANTILLA_WHATSAPP_DEFAULT,
  tarifa_consulta: "",
  tarifa_control: "",
  tarifa_procedimiento: "",
};

const VARIABLES = ["{PACIENTE}", "{FECHA}", "{HORA}", "{TIPO}", "{ESPECIALIDAD}", "{MEDICO}", "{NOTAS}", "{TEL_DOCTOR}"];

function Ajustes() {
  const [form, setForm] = useState(VACIO);
  const [registroId, setRegistroId] = useState(null);
  const [guardado, setGuardado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const fileRef = useRef(null);
  const { user, refresh } = useAuth();
  const [nombrePerfil, setNombrePerfil] = useState("");
  const [mppsPerfil, setMppsPerfil] = useState("");
  const [perfilMsg, setPerfilMsg] = useState("");
  const [claveMsg, setClaveMsg] = useState("");

  useEffect(() => {
    setNombrePerfil(user?.full_name || "");
    setMppsPerfil(user?.mpps || "");
  }, [user]);

  const guardarPerfil = async () => {
    if (!nombrePerfil.trim()) return;
    await base44.auth.updateMe({ full_name: nombrePerfil.trim(), mpps: mppsPerfil.trim() });
    await refresh();
    setPerfilMsg("Perfil actualizado");
    setTimeout(() => setPerfilMsg(""), 2400);
  };

  const cambiarClave = async () => {
    setClaveMsg("");
    try {
      await base44.auth.resetPasswordRequest(user?.email);
      setClaveMsg("Le enviamos un enlace para crear una nueva contraseña.");
    } catch {
      setClaveMsg("No se pudo enviar el enlace. Intente de nuevo.");
    }
  };

  useEffect(() => {
    catalogo.configuracion().then((cfg) => {
      if (cfg) {
        setRegistroId(cfg.id);
        setForm({ ...VACIO, ...cfg });
      }
    });
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const guardar = async () => {
    setMensaje("");
    const payload = await conCentro({
      ...form,
      clave: "principal",
      tarifa_consulta: Number(form.tarifa_consulta) || 0,
      tarifa_control: Number(form.tarifa_control) || 0,
      tarifa_procedimiento: Number(form.tarifa_procedimiento) || 0,
    });
    if (registroId) await base44.entities.Configuracion.update(registroId, payload);
    else {
      const creado = await base44.entities.Configuracion.create(payload);
      setRegistroId(creado.id);
    }
    invalidarCatalogo();
    window.dispatchEvent(new Event("medicapp:centro-cambio"));
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2200);
  };

  const exportar = async () => {
    const [pacientes, consultas, citas, tratamientos, ordenes] = await Promise.all([
      base44.entities.Paciente.list({ limit: 500 }),
      base44.entities.Consulta.list({ limit: 500 }),
      base44.entities.Cita.list({ limit: 500 }),
      base44.entities.Tratamiento.list({ limit: 500 }),
      base44.entities.Orden.list({ limit: 500 }),
    ]);
    const data = {
      exportado_en: new Date().toISOString(),
      pacientes: pacientes?.items || [],
      consultas: consultas?.items || [],
      citas: citas?.items || [],
      tratamientos: tratamientos?.items || [],
      ordenes: ordenes?.items || [],
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crm-clinico-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importar = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setMensaje("");
    try {
      const texto = await archivo.text();
      const data = JSON.parse(texto);
      const pacientes = Array.isArray(data) ? data : data.pacientes || [];
      const centroId = await centroIdActual();
      const limpios = pacientes.map((p) => {
        const { id, created_date, updated_date, created_by_id, ...resto } = p;
        return centroId ? { ...resto, centro_id: centroId } : resto;
      });
      if (limpios.length === 0) {
        setMensaje("El archivo no contiene pacientes para importar.");
        return;
      }
      await base44.entities.Paciente.bulkCreate(limpios);
      invalidarCatalogo();
      setMensaje(`${limpios.length} paciente(s) importados correctamente.`);
    } catch (err) {
      setMensaje(`No se pudo importar: ${err?.message || "archivo inválido"}`);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Configuración"
        title="Ajustes del centro"
        description="Identidad institucional usada en los PDF, plantilla de recordatorios y referencias de interoperabilidad."
      >
        <Button onClick={guardar}>
          <Save className="h-3.5 w-3.5" /> {guardado ? "Guardado" : "Guardar cambios"}
        </Button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="surface p-5">
          <h2 className="mb-3 text-[14px] font-semibold">Identidad de la clínica</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre del centro" className="sm:col-span-2">
              <TextInput value={form.nombre_centro} onChange={set("nombre_centro")} placeholder="Ej: Clínica Salud Integral C.A." />
            </Field>
            <Field label="Nombre del propietario / responsable" className="sm:col-span-2" hint="Se imprime en el pie de cada PDF.">
              <TextInput
                value={form.responsable_nombre || ""}
                onChange={set("responsable_nombre")}
                placeholder="Dra. Elena Suárez"
              />
            </Field>
            <Field label="RIF">
              <TextInput value={form.rif} onChange={set("rif")} placeholder="J-505372025" />
            </Field>
            <Field label="Teléfono">
              <TextInput value={form.telefono} onChange={set("telefono")} placeholder="0412-1465902" />
            </Field>
            <Field label="Instagram">
              <TextInput value={form.instagram} onChange={set("instagram")} placeholder="@miclinica" />
            </Field>
            <Field label="URL del logo (opcional)">
              <TextInput value={form.logo_url} onChange={set("logo_url")} placeholder="https://…" />
            </Field>
            <Field label="Dirección" className="sm:col-span-2">
              <TextArea rows={2} value={form.direccion} onChange={set("direccion")} />
            </Field>
          </div>
        </section>

        <IdentidadMarca form={form} set={set} />

        <section className="surface p-5">
          <h2 className="mb-1 text-[14px] font-semibold">Plantilla de recordatorio WhatsApp</h2>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            Se completa automáticamente con los datos de cada cita al pulsar “Enviar WhatsApp”.
          </p>
          <div className="mb-2 flex flex-wrap gap-1">
            {VARIABLES.map((v) => (
              <button
                key={v}
                onClick={() => setForm((f) => ({ ...f, plantilla_whatsapp: `${f.plantilla_whatsapp}${v}` }))}
                className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary hover:bg-primary/10"
              >
                {v}
              </button>
            ))}
          </div>
          <TextArea rows={6} value={form.plantilla_whatsapp} onChange={set("plantilla_whatsapp")} />
          <div className="mt-3 rounded-lg bg-secondary/60 p-3 text-[11.5px] leading-relaxed">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Vista previa</p>
            {renderPlantilla(form.plantilla_whatsapp, {
              PACIENTE: "María Fernández",
              FECHA: "12/12/2026",
              HORA: "09:30",
              TIPO: "Consulta",
              ESPECIALIDAD: "Ginecología",
              MEDICO: "Dra. Elena Suárez",
              NOTAS: "",
              TEL_DOCTOR: form.telefono || "0412-1465902",
            })}
          </div>
        </section>

        <section className="surface p-5">
          <h2 className="mb-1 text-[14px] font-semibold">Tarifas de consulta</h2>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            El costo que cobra el centro. Cuando se registra una consulta, ese monto entra automáticamente en Ingresos y
            egresos.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Consulta">
              <TextInput
                type="number"
                min="0"
                value={form.tarifa_consulta ?? ""}
                onChange={set("tarifa_consulta")}
                placeholder="0"
              />
            </Field>
            <Field label="Control">
              <TextInput
                type="number"
                min="0"
                value={form.tarifa_control ?? ""}
                onChange={set("tarifa_control")}
                placeholder="0"
              />
            </Field>
            <Field label="Procedimiento">
              <TextInput
                type="number"
                min="0"
                value={form.tarifa_procedimiento ?? ""}
                onChange={set("tarifa_procedimiento")}
                placeholder="0"
              />
            </Field>
          </div>
          <p className="mt-2 text-[10.5px] text-muted-foreground">Deje 0 si no desea registrar ingresos automáticos.</p>
        </section>

        <section className="surface p-5">
          <h2 className="mb-3 text-[14px] font-semibold">Interoperabilidad y referencias</h2>
          <div className="space-y-2">
            {[
              { nombre: "Arboreal Omni Scale Flow", url: "https://arboreal-omni-scale-flow.base44.app", desc: "Flujos y escalas clínicas de referencia" },
              { nombre: "MedicApp (consulta externa)", url: "https://medicapp-o8o.caffeine.xyz", desc: "Módulos clínicos y farmacéuticos" },
            ].map((i) => (
              <a
                key={i.url}
                href={i.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2.5 transition-colors hover:bg-secondary/50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold">{i.nombre}</span>
                  <span className="text-[11px] text-muted-foreground">{i.desc}</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" />
              </a>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportar}>
              <Download className="h-3.5 w-3.5" /> Exportar datos (JSON)
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Importar pacientes
            </Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importar} />
          </div>
          {mensaje && <p className="mt-2 text-[11.5px] font-medium text-primary">{mensaje}</p>}
        </section>

        <RespaldoDatos />

        <section className="surface p-5">
          <h2 className="mb-1 text-[14px] font-semibold">Mi perfil</h2>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            Su nombre se muestra en el CRM y lo identifica al emitir documentos.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre y apellido">
              <TextInput
                value={nombrePerfil}
                onChange={(e) => setNombrePerfil(e.target.value)}
                placeholder="Dra. Elena Suárez"
              />
            </Field>
            <Field label="Código MPPS" hint="Ministerio del Poder Popular para la Salud. Se imprime en sus documentos.">
              <TextInput
                value={mppsPerfil}
                onChange={(e) => setMppsPerfil(e.target.value)}
                placeholder="MPPS 108245"
              />
            </Field>
            <Field label="Correo de la cuenta">
              <div className="flex h-[38px] items-center rounded-lg border border-dashed border-border bg-card px-3 text-[12.5px] text-muted-foreground">
                {user?.email || "—"}
              </div>
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={guardarPerfil}>
              <UserRound className="h-3.5 w-3.5" /> Guardar perfil
            </Button>
            {perfilMsg && <span className="text-[11.5px] font-medium text-primary">{perfilMsg}</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <Button variant="outline" onClick={cambiarClave}>
              <KeyRound className="h-3.5 w-3.5" /> Cambiar mi contraseña
            </Button>
            {claveMsg && <span className="text-[11.5px] font-medium text-primary">{claveMsg}</span>}
          </div>
        </section>

        <section className="surface p-5">
          <h2 className="mb-2 flex items-center gap-2 text-[14px] font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" /> Acceso y seguridad
          </h2>
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            La historia clínica es información sensible. Todo el personal de este centro comparte pacientes, consultas y
            órdenes, y ningún usuario de otro centro puede ver estos datos: el propietario del CRM asigna cada cuenta a
            su centro desde el panel de plataforma.
          </p>
          <ul className="mt-3 space-y-1.5 text-[11.5px] text-muted-foreground">
            <li>· Trazabilidad: cada orden, reposo y documento referencia su <span className="font-mono">id_consulta</span> y <span className="font-mono">id_paciente</span>.</li>
            <li>· Los PDF se generan en tamaño carta desde cada consulta y se anexan al control de órdenes.</li>
            <li>· Los recordatorios se envían por WhatsApp con la plantilla configurada.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}