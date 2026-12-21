import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";
import { ETAPAS_TRATAMIENTO, money, toISODate } from "@/lib/clinica";

const VACIO = {
  paciente_id: "",
  medico_nombre: "",
  especialidad: "",
  descripcion_tratamiento: "",
  monto_total: "",
  monto_abonado: "",
  etapa: "Cotizado",
  fecha_inicio: toISODate(new Date()),
  notas: "",
};

export default function TratamientoForm({ open, onOpenChange, tratamiento, pacientes, medicos, especialidades, onSaved }) {
  const [form, setForm] = useState(VACIO);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      const limpio = tratamiento
        ? Object.fromEntries(Object.entries(tratamiento).map(([k, v]) => [k, v ?? ""]))
        : null;
      setForm(limpio ? { ...VACIO, ...limpio } : VACIO);
    }
  }, [open, tratamiento]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const saldo = Number(form.monto_total || 0) - Number(form.monto_abonado || 0);

  const guardar = async (e) => {
    e.preventDefault();
    const paciente = pacientes.find((p) => p.id === form.paciente_id);
    if (!paciente || !form.descripcion_tratamiento.trim()) {
      setError("Seleccione el paciente y describa el tratamiento.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        paciente_id: paciente.id,
        paciente_nombre: paciente.nombre_completo,
        medico_nombre: form.medico_nombre,
        especialidad: form.especialidad,
        descripcion_tratamiento: form.descripcion_tratamiento,
        monto_total: Number(form.monto_total || 0),
        monto_abonado: Number(form.monto_abonado || 0),
        etapa: form.etapa,
        fecha_inicio: form.fecha_inicio,
        notas: form.notas,
      };
      if (tratamiento?.id) await base44.entities.Tratamiento.update(tratamiento.id, payload);
      else await base44.entities.Tratamiento.create(await conCentro(payload));
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el presupuesto.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{tratamiento ? "Editar tratamiento" : "Nuevo presupuesto"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-3">
          <Field label="Paciente">
            <Select value={form.paciente_id} onChange={set("paciente_id")}>
              <option value="">Seleccione…</option>
              {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre_completo} — {p.cedula}</option>)}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Médico">
              <Select value={form.medico_nombre} onChange={set("medico_nombre")}>
                <option value="">Seleccione…</option>
                {medicos.map((m) => <option key={m.id} value={m.nombre_completo}>{m.nombre_completo}</option>)}
              </Select>
            </Field>
            <Field label="Especialidad">
              <Select value={form.especialidad} onChange={set("especialidad")}>
                <option value="">Seleccione…</option>
                {especialidades.map((e) => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Descripción del tratamiento">
            <TextArea rows={2} value={form.descripcion_tratamiento} onChange={set("descripcion_tratamiento")} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Monto total ($)">
              <TextInput type="number" step="0.01" value={form.monto_total} onChange={set("monto_total")} />
            </Field>
            <Field label="Monto abonado ($)">
              <TextInput type="number" step="0.01" value={form.monto_abonado} onChange={set("monto_abonado")} />
            </Field>
            <Field label="Etapa">
              <Select value={form.etapa} onChange={set("etapa")}>
                {ETAPAS_TRATAMIENTO.map((e) => <option key={e}>{e}</option>)}
              </Select>
            </Field>
            <Field label="Fecha de inicio">
              <TextInput type="date" value={form.fecha_inicio || ""} onChange={set("fecha_inicio")} />
            </Field>
          </div>
          <div className="rounded-lg bg-secondary/60 px-3 py-2 text-[12px]">
            Saldo pendiente calculado: <strong className="text-primary">${money(saldo)}</strong>
          </div>
          <Field label="Notas">
            <TextArea rows={2} value={form.notas} onChange={set("notas")} />
          </Field>
          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] font-medium text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}