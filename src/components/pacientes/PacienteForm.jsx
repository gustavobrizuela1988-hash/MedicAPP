import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { invalidarCatalogo } from "@/lib/catalogo";
import { conCentro } from "@/lib/centroActual";
import { registrarAuditoria } from "@/lib/auditoria";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, TextInput, TextArea, Select, Button } from "@/components/forms/FormField";
import { nextCode } from "@/lib/clinica";

const VACIO = {
  nombre_completo: "",
  cedula: "",
  fecha_nacimiento: "",
  sexo: "Femenino",
  grupo_sanguineo: "",
  telefono: "",
  correo: "",
  direccion: "",
  representante_responsable: "",
  alergias_criticas: "",
  antecedentes: "",
  notas: "",
};

export default function PacienteForm({ open, onOpenChange, paciente, onSaved }) {
  const [form, setForm] = useState(VACIO);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    const limpio = paciente
      ? Object.fromEntries(Object.entries(paciente).map(([k, v]) => [k, v ?? ""]))
      : null;
    setForm(limpio ? { ...VACIO, ...limpio } : VACIO);
  }, [open, paciente]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre_completo.trim() || !form.cedula.trim()) {
      setError("Nombre completo y cédula son obligatorios.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, activo: true };
      delete payload.id;
      delete payload.created_date;
      delete payload.updated_date;
      delete payload.created_by_id;
      let guardado;
      if (paciente?.id) {
        guardado = await base44.entities.Paciente.update(paciente.id, payload);
      } else {
        payload.codigo = await nextCode(base44.entities.Paciente, "codigo", "PAC");
        guardado = await base44.entities.Paciente.create(await conCentro(payload));
      }
      invalidarCatalogo();
      await registrarAuditoria(
        "Paciente",
        paciente?.id ? "Editar" : "Crear",
        `${guardado?.nombre_completo || form.nombre_completo} · CI ${form.cedula}`,
        guardado?.id
      );
      onSaved?.(guardado);
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el paciente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{paciente ? "Editar paciente" : "Nuevo paciente"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre completo" className="sm:col-span-2">
              <TextInput value={form.nombre_completo} onChange={set("nombre_completo")} placeholder="María Fernández" />
            </Field>
            <Field label="Cédula / DNI">
              <TextInput value={form.cedula} onChange={set("cedula")} placeholder="V-12345678" />
            </Field>
            <Field label="Fecha de nacimiento">
              <TextInput type="date" value={form.fecha_nacimiento || ""} onChange={set("fecha_nacimiento")} />
            </Field>
            <Field label="Sexo">
              <Select value={form.sexo} onChange={set("sexo")}>
                {["Femenino", "Masculino", "Otro"].map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Grupo sanguíneo">
              <TextInput value={form.grupo_sanguineo} onChange={set("grupo_sanguineo")} placeholder="O+" />
            </Field>
            <Field label="Teléfono (WhatsApp)">
              <TextInput value={form.telefono} onChange={set("telefono")} placeholder="0412-0000000" />
            </Field>
            <Field label="Correo">
              <TextInput type="email" value={form.correo} onChange={set("correo")} placeholder="paciente@correo.com" />
            </Field>
            <Field label="Representante / responsable" className="sm:col-span-2">
              <TextInput value={form.representante_responsable} onChange={set("representante_responsable")} placeholder="Madre, padre o tutor" />
            </Field>
            <Field label="Alergias críticas" className="sm:col-span-2" hint="Se muestra como alerta roja en ficha, consultas, agenda y documentos.">
              <TextArea rows={2} value={form.alergias_criticas} onChange={set("alergias_criticas")} placeholder="Penicilina, látex…" />
            </Field>
            <Field label="Antecedentes" className="sm:col-span-2">
              <TextArea rows={2} value={form.antecedentes} onChange={set("antecedentes")} />
            </Field>
            <Field label="Dirección" className="sm:col-span-2">
              <TextInput value={form.direccion} onChange={set("direccion")} />
            </Field>
          </div>
          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] font-medium text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar paciente"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}