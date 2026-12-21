import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";
import { registrarAuditoria } from "@/lib/auditoria";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";
import { toISODate } from "@/lib/clinica";

export default function CitaForm({ open, onOpenChange, pacientes, medicos, especialidades, fecha, onSaved }) {
  const [form, setForm] = useState({
    paciente_id: "",
    medico_id: "",
    especialidad: "",
    fecha_cita: fecha || toISODate(new Date()),
    hora_cita: "08:00",
    tipo_atencion: "Consulta",
    notas: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setError("");
      setForm((f) => ({ ...f, fecha_cita: fecha || toISODate(new Date()) }));
    }
  }, [open, fecha]);

  const set = (k) => (e) => {
    const valor = e.target.value;
    setForm((f) => {
      const next = { ...f, [k]: valor };
      if (k === "medico_id") {
        const med = medicos.find((m) => m.id === valor);
        if (med && !f.especialidad) next.especialidad = med.especialidad_principal || "";
      }
      return next;
    });
  };

  const guardar = async (e) => {
    e.preventDefault();
    const paciente = pacientes.find((p) => p.id === form.paciente_id);
    const medico = medicos.find((m) => m.id === form.medico_id);
    if (!paciente) {
      setError("Seleccione el paciente.");
      return;
    }
    setSaving(true);
    try {
      const creada = await base44.entities.Cita.create(await conCentro({
        paciente_id: paciente.id,
        paciente_nombre: paciente.nombre_completo,
        paciente_telefono: paciente.telefono || "",
        paciente_correo: paciente.correo || "",
        paciente_alergias: paciente.alergias_criticas || "",
        medico_id: form.medico_id,
        medico_nombre: medico?.nombre_completo || "",
        especialidad: form.especialidad,
        fecha_cita: form.fecha_cita,
        hora_cita: form.hora_cita,
        tipo_atencion: form.tipo_atencion,
        notas: form.notas,
        estado_cita: "Programada",
        recordatorio_enviado: false,
      }));
      await registrarAuditoria(
        "Cita",
        "Crear",
        `${paciente.nombre_completo} · ${form.fecha_cita} ${form.hora_cita}`,
        creada?.id
      );
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo agendar la cita.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nueva cita</DialogTitle>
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
              <Select value={form.medico_id} onChange={set("medico_id")}>
                <option value="">Seleccione…</option>
                {medicos.map((m) => <option key={m.id} value={m.id}>{m.nombre_completo}</option>)}
              </Select>
            </Field>
            <Field label="Especialidad">
              <Select value={form.especialidad} onChange={set("especialidad")}>
                <option value="">Seleccione…</option>
                {especialidades.filter((e) => e.activa !== false).map((e) => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
              </Select>
            </Field>
            <Field label="Fecha">
              <TextInput type="date" value={form.fecha_cita} onChange={set("fecha_cita")} />
            </Field>
            <Field label="Hora">
              <TextInput type="time" value={form.hora_cita} onChange={set("hora_cita")} />
            </Field>
            <Field label="Tipo de atención" className="sm:col-span-2">
              <Select value={form.tipo_atencion} onChange={set("tipo_atencion")}>
                {["Consulta", "Control", "Procedimiento", "Emergencia"].map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Notas para el recordatorio" className="sm:col-span-2">
              <TextArea rows={2} value={form.notas} onChange={set("notas")} />
            </Field>
          </div>
          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] font-medium text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Agendar cita"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
