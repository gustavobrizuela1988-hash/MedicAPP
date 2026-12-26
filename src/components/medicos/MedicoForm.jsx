import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { invalidarCatalogo } from "@/lib/catalogo";
import { conCentro } from "@/lib/centroActual";
import { DIAS_ORDEN, resumenHorarios } from "@/lib/horarios";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";

const VACIO = {
  nombre_completo: "",
  especialidad_principal: "",
  especialidades_secundarias: "",
  colegiatura_mpps: "",
  consultorio_sede: "",
  horario: "",
  tarifa_consulta: "",
  telefono: "",
  correo: "",
};

const BLOQUE_VACIO = { dia: "Lunes", inicio: "08:00", fin: "12:00", intervalo: 30 };

export default function MedicoForm({ open, onOpenChange, medico, especialidades, onSaved }) {
  const [form, setForm] = useState(VACIO);
  const [horarios, setHorarios] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    const limpio = medico
      ? Object.fromEntries(Object.entries(medico).map(([k, v]) => [k, v ?? ""]))
      : null;
    setForm(
      limpio
        ? { ...VACIO, ...limpio, especialidades_secundarias: (medico.especialidades_secundarias || []).join(", ") }
        : VACIO
    );
    setHorarios(
      Array.isArray(medico?.horarios_atencion) && medico.horarios_atencion.length > 0
        ? medico.horarios_atencion
        : [{ ...BLOQUE_VACIO }]
    );
  }, [open, medico]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre_completo.trim()) {
      setError("El nombre del médico es obligatorio.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nombre_completo: form.nombre_completo,
        especialidad_principal: form.especialidad_principal,
        especialidades_secundarias: form.especialidades_secundarias
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        colegiatura_mpps: form.colegiatura_mpps,
        consultorio_sede: form.consultorio_sede,
        horarios_atencion: horarios,
        horario: resumenHorarios(horarios) || form.horario,
        tarifa_consulta: Number(form.tarifa_consulta || 0),
        telefono: form.telefono,
        correo: form.correo,
        activo: true,
      };
      if (medico?.id) await base44.entities.Medico.update(medico.id, payload);
      else await base44.entities.Medico.create(await conCentro(payload));
      invalidarCatalogo();
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el médico.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{medico ? "Editar médico" : "Nuevo médico"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-3">
          <Field label="Nombre completo">
            <TextInput value={form.nombre_completo} onChange={set("nombre_completo")} placeholder="Dra. Elena Suárez" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Especialidad principal">
              <Select value={form.especialidad_principal} onChange={set("especialidad_principal")}>
                <option value="">Seleccione…</option>
                {especialidades.map((e) => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
              </Select>
            </Field>
            <Field label="Colegiatura / MPPS">
              <TextInput value={form.colegiatura_mpps} onChange={set("colegiatura_mpps")} placeholder="MPPS 12345" />
            </Field>
          </div>
          <Field label="Especialidades secundarias" hint="Separadas por coma.">
            <TextInput value={form.especialidades_secundarias} onChange={set("especialidades_secundarias")} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Consultorio / sede">
              <TextInput value={form.consultorio_sede} onChange={set("consultorio_sede")} placeholder="Sede Centro" />
            </Field>
            <Field label="Tarifa de consulta ($)">
              <TextInput type="number" step="0.01" value={form.tarifa_consulta} onChange={set("tarifa_consulta")} />
            </Field>
            <Field label="Teléfono">
              <TextInput value={form.telefono} onChange={set("telefono")} placeholder="0412-0000000" />
            </Field>
            <Field label="Correo">
              <TextInput type="email" value={form.correo} onChange={set("correo")} />
            </Field>
          </div>

          <div className="rounded-xl border border-border bg-secondary/25 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="field-label">Horarios de atención (para citas 24/7)</p>
              <button
                type="button"
                onClick={() => setHorarios((h) => [...h, { ...BLOQUE_VACIO }])}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-semibold text-primary hover:bg-secondary"
              >
                <Plus className="h-3 w-3" /> Añadir horario
              </button>
            </div>
            <div className="space-y-2">
              {horarios.map((b, idx) => (
                <div key={idx} className="grid grid-cols-[1.2fr_1fr_1fr_80px_32px] items-center gap-1.5">
                  <Select
                    className="h-8 py-0 text-[11.5px]"
                    value={b.dia}
                    onChange={(e) =>
                      setHorarios((prev) => prev.map((x, i) => (i === idx ? { ...x, dia: e.target.value } : x)))
                    }
                  >
                    {DIAS_ORDEN.map((d) => <option key={d} value={d}>{d}</option>)}
                  </Select>
                  <TextInput
                    type="time"
                    className="h-8 px-2 text-[11.5px]"
                    value={b.inicio}
                    onChange={(e) =>
                      setHorarios((prev) => prev.map((x, i) => (i === idx ? { ...x, inicio: e.target.value } : x)))
                    }
                  />
                  <TextInput
                    type="time"
                    className="h-8 px-2 text-[11.5px]"
                    value={b.fin}
                    onChange={(e) =>
                      setHorarios((prev) => prev.map((x, i) => (i === idx ? { ...x, fin: e.target.value } : x)))
                    }
                  />
                  <Select
                    className="h-8 py-0 text-[11px]"
                    value={b.intervalo || 30}
                    onChange={(e) =>
                      setHorarios((prev) => prev.map((x, i) => (i === idx ? { ...x, intervalo: Number(e.target.value) } : x)))
                    }
                  >
                    <option value={15}>15m</option>
                    <option value={20}>20m</option>
                    <option value={30}>30m</option>
                    <option value={45}>45m</option>
                    <option value={60}>60m</option>
                  </Select>
                  <button
                    type="button"
                    onClick={() => setHorarios((prev) => prev.filter((_, i) => i !== idx))}
                    className="grid h-8 w-8 place-items-center rounded-md text-destructive hover:bg-destructive/10"
                    title="Quitar horario"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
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