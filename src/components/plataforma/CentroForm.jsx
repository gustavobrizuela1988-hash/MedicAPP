import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/ui/password-input";
import { base44 } from "@/api/base44Client";
import { ESTADOS_CENTRO, FEATURES, MODULOS, MODULO_IDS, TIPOS_CENTRO } from "@/lib/modulos";
import { cargarPlanes } from "@/lib/planes";
import { ESPECIALIDADES_BASE } from "@/lib/especialidades";
import { invalidarCatalogo } from "@/lib/catalogo";
import { toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

const VACIO = {
  nombre: "",
  tipo: "Consultorio",
  modulo: "consultorio",
  estado: "Prueba",
  especialidades: [],
  todas_especialidades: false,
  rif: "",
  ciudad: "",
  direccion: "",
  telefono: "",
  correo: "",
  contacto_nombre: "",
  admin_email: "",
  admin_password: "",
  fecha_alta: "",
  mensualidad: "",
  notas: "",
};

export default function CentroForm({ open, onOpenChange, centro, onSaved }) {
  const [form, setForm] = useState(VACIO);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [planes, setPlanes] = useState(() =>
    MODULO_IDS.map((id) => ({
      codigo: id,
      nombre: MODULOS[id].nombre,
      resumen: MODULOS[id].resumen,
      precio: MODULOS[id].precio,
    }))
  );

  useEffect(() => {
    if (!open) return;
    setError("");
    cargarPlanes().then(setPlanes).catch(() => {});
    const limpio = centro
      ? Object.fromEntries(Object.entries(centro).map(([k, v]) => [k, v ?? ""]))
      : null;
    if (!centro) {
      setForm({ ...VACIO, admin_password: "Medic2026!", fecha_alta: toISODate(new Date()) });
      return;
    }
    setForm({
      ...VACIO,
      ...limpio,
      admin_password: "",
      especialidades: Array.isArray(centro.especialidades) ? centro.especialidades : [],
      todas_especialidades: !!centro.todas_especialidades,
    });
  }, [open, centro]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const alternarEspecialidad = (nombre) =>
    setForm((f) => ({
      ...f,
      especialidades: f.especialidades.includes(nombre)
        ? f.especialidades.filter((n) => n !== nombre)
        : [...f.especialidades, nombre],
    }));

  const guardar = async () => {
    if (!form.nombre.trim()) {
      setError("Escriba el nombre del centro.");
      return;
    }
    if (!form.todas_especialidades && form.especialidades.length === 0) {
      setError("Seleccione la especialidad que manejará el centro o marque «Todas».");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, mensualidad: Number(form.mensualidad || 0) };
      ["id", "created_by_id", "created_date", "updated_date", "admin_password"].forEach((k) => delete payload[k]);
      const guardado = centro?.id
        ? await base44.entities.Centro.update(centro.id, payload)
        : await base44.entities.Centro.create(payload);

      // Al crear la subcuenta, se generan sus plantillas clínicas con las especialidades elegidas.
      if (!centro?.id) {
        const lista = form.todas_especialidades ? ESPECIALIDADES_BASE : form.especialidades;
        if (lista.length > 0) {
          await base44.entities.Especialidad.bulkCreate(
            lista.map((nombre, i) => ({
              nombre,
              centro_id: guardado.id,
              activa: true,
              orden: i,
              descripcion: "Plantilla creada al dar de alta el centro.",
            }))
          );
        }
      }

      const adminEmail = String(form.admin_email || "").trim().toLowerCase();
      const adminPass = String(form.admin_password || "").trim();
      if (adminEmail) {
        const page = await base44.entities.User.list({ limit: 500 });
        const users = page?.items || page || [];
        const existente = users.find((u) => String(u.email || "").toLowerCase() === adminEmail);
        if (existente) {
          await base44.entities.User.update(existente.id, {
            centro_id: guardado.id,
            cargo: "Administrador",
            ...(form.contacto_nombre?.trim() ? { full_name: form.contacto_nombre.trim() } : {}),
            ...(adminPass ? { password: adminPass } : {}),
          });
        } else {
          await base44.entities.User.create({
            email: adminEmail,
            password: adminPass || "Medic2026!",
            full_name: form.contacto_nombre?.trim() || adminEmail.split("@")[0],
            role: "user",
            cargo: "Administrador",
            centro_id: guardado.id,
          });
        }
      }

      invalidarCatalogo();
      onSaved?.(guardado);
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el centro.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{centro?.id ? "Editar centro" : "Nuevo centro cliente"}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre del centro" className="sm:col-span-2">
            <TextInput value={form.nombre} onChange={set("nombre")} placeholder="Clínica Santa Rosa C.A." />
          </Field>
          <Field label="Tipo">
            <Select value={form.tipo} onChange={set("tipo")}>
              {TIPOS_CENTRO.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Estado comercial">
            <Select value={form.estado} onChange={set("estado")}>
              {ESTADOS_CENTRO.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="RIF">
            <TextInput value={form.rif} onChange={set("rif")} placeholder="J-123456789" />
          </Field>
          <Field label="Ciudad">
            <TextInput value={form.ciudad} onChange={set("ciudad")} placeholder="Coro, Falcón" />
          </Field>
          <Field label="Teléfono">
            <TextInput value={form.telefono} onChange={set("telefono")} placeholder="0412-0000000" />
          </Field>
          <Field label="Correo del centro">
            <TextInput value={form.correo} onChange={set("correo")} placeholder="contacto@clinica.com" />
          </Field>
          <Field label="Persona de contacto">
            <TextInput value={form.contacto_nombre} onChange={set("contacto_nombre")} placeholder="Dra. Ana Pérez" />
          </Field>
          <Field label="Correo del administrador (Usuario)" hint="Con este correo entra el cliente a su CRM.">
            <TextInput value={form.admin_email} onChange={set("admin_email")} placeholder="admin@clinica.com" />
          </Field>
          <Field
            label="Contraseña del administrador"
            className="sm:col-span-2"
            hint={centro?.id ? "Déjala vacía si no deseas cambiar la contraseña actual." : "Contraseña inicial para que el cliente entre a su CRM."}
          >
            <PasswordInput
              value={form.admin_password}
              onChange={set("admin_password")}
              placeholder={centro?.id ? "Dejar vacío para mantener la actual" : "Medic2026!"}
            />
          </Field>
          <Field label="Mensualidad (USD)">
            <TextInput type="number" value={form.mensualidad} onChange={set("mensualidad")} placeholder="0" />
          </Field>
          <Field label="Fecha de alta">
            <TextInput type="date" value={form.fecha_alta} onChange={set("fecha_alta")} />
          </Field>
          <Field label="Dirección" className="sm:col-span-2">
            <TextArea rows={2} value={form.direccion} onChange={set("direccion")} />
          </Field>
          <Field label="Notas internas" className="sm:col-span-2">
            <TextArea rows={2} value={form.notas} onChange={set("notas")} />
          </Field>
        </div>

        <div>
          <p className="field-label mb-2">Especialidades que manejará</p>
          <div className="mb-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, todas_especialidades: true }))}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition-all",
                form.todas_especialidades
                  ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/15"
                  : "border-border text-muted-foreground hover:bg-secondary"
              )}
            >
              {form.todas_especialidades && <Check className="h-3 w-3" />} Todas las especialidades
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, todas_especialidades: false }))}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition-all",
                !form.todas_especialidades
                  ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/15"
                  : "border-border text-muted-foreground hover:bg-secondary"
              )}
            >
              {!form.todas_especialidades && <Check className="h-3 w-3" />} Una o varias específicas
            </button>
          </div>

          {form.todas_especialidades ? (
            <p className="text-[11px] text-muted-foreground">
              El centro arrancará con las {ESPECIALIDADES_BASE.length} plantillas del catálogo.
            </p>
          ) : (
            <div className="rounded-xl border border-border p-2.5">
              <div className="flex flex-wrap gap-1.5">
                {ESPECIALIDADES_BASE.map((nombre) => {
                  const activa = form.especialidades.includes(nombre);
                  return (
                    <button
                      key={nombre}
                      type="button"
                      onClick={() => alternarEspecialidad(nombre)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                        activa
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:bg-secondary"
                      )}
                    >
                      {nombre}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[10.5px] text-muted-foreground">
                {form.especialidades.length === 0
                  ? "Seleccione la especialidad del concepto del centro."
                  : `${form.especialidades.length} especialidad(es) seleccionada(s).`}
              </p>
            </div>
          )}
        </div>

        <div>
          <p className="field-label mb-2">Módulo contratado</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {planes.map((plan) => {
              const id = plan.codigo;
              const m = MODULOS[id];
              const activo = form.modulo === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, modulo: id, mensualidad: String(plan.precio) }))}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-all",
                    activo ? "border-primary bg-primary/5 ring-2 ring-primary/15" : "border-border hover:bg-secondary/60"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-semibold leading-tight">{plan.nombre}</p>
                    {activo && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-primary">${plan.precio}/mes</p>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{plan.resumen}</p>
                  <ul className="mt-2 space-y-0.5">
                    {m.features.slice(0, 5).map((f) => (
                      <li key={f} className="text-[10.5px] text-muted-foreground">· {FEATURES[f]}</li>
                    ))}
                    {m.features.length > 5 && (
                      <li className="text-[10.5px] font-medium text-primary">+{m.features.length - 5} funciones más</li>
                    )}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>

        {error && <p className="text-[11.5px] font-medium text-destructive">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={guardar} disabled={saving}>{saving ? "Guardando…" : "Guardar centro"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}