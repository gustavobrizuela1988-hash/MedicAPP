import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { base44 } from "@/api/base44Client";
import { COLUMNAS_PIPELINE, EMBUDOS, ORIGENES_LEAD } from "@/lib/saasData";

export default function NuevoLeadDialog({ open, onOpenChange, embudoDefault, onSaved }) {
  const [form, setForm] = useState({
    nombre: "",
    especialidad: "Pediatría",
    consultorio: "",
    ciudad: "",
    telefono: "",
    email: "",
    origen: "Meta Ads",
    mrr_estimado: "59",
    embudo: embudoDefault || EMBUDOS[0].id,
    etapa: COLUMNAS_PIPELINE[0],
    fecha_demo: "",
    hora_demo: "",
    consultorios_num: "1",
    volumen_pacientes: "100",
  });
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    setSaving(true);
    try {
      await base44.entities.LeadMedico.create({
        ...form,
        mrr_estimado: Number(form.mrr_estimado) || 29,
        consultorios_num: Number(form.consultorios_num) || 1,
        volumen_pacientes: Number(form.volumen_pacientes) || 100,
        responsable: "Gustavo Brizuela",
        no_leido: true,
        pendiente_respuesta: true,
        ventana_24h_expirada: false,
        actividades: { whatsapp: 1, llamada: 0, nota: 0, tarea: 1 },
        etiquetas: [form.especialidad, form.origen],
        ultimo_mensaje: "Lead registrado en el pipeline comercial.",
        ultimo_mensaje_hora: "Ahora",
        mensajes: [],
      });
      onSaved?.();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nuevo Lead Médico</DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre del médico" className="sm:col-span-2">
            <TextInput value={form.nombre} onChange={set("nombre")} placeholder="Dra. Mariana Salcedo" required />
          </Field>
          <Field label="Especialidad">
            <TextInput value={form.especialidad} onChange={set("especialidad")} placeholder="Pediatría" />
          </Field>
          <Field label="Consultorio / Clínica">
            <TextInput value={form.consultorio} onChange={set("consultorio")} placeholder="Centro Pediátrico..." />
          </Field>
          <Field label="Ciudad">
            <TextInput value={form.ciudad} onChange={set("ciudad")} placeholder="Caracas" />
          </Field>
          <Field label="Origen del lead">
            <Select value={form.origen} onChange={set("origen")}>
              {ORIGENES_LEAD.map((o) => <option key={o}>{o}</option>)}
            </Select>
          </Field>
          <Field label="WhatsApp / Teléfono">
            <TextInput value={form.telefono} onChange={set("telefono")} placeholder="+58 414-0000000" />
          </Field>
          <Field label="Correo electrónico">
            <TextInput type="email" value={form.email} onChange={set("email")} placeholder="doctor@clinica.com" />
          </Field>
          <Field label="Embudo">
            <Select value={form.embudo} onChange={set("embudo")}>
              {EMBUDOS.map((em) => <option key={em.id} value={em.id}>{em.nombre}</option>)}
            </Select>
          </Field>
          <Field label="MRR estimado (USD)">
            <TextInput type="number" value={form.mrr_estimado} onChange={set("mrr_estimado")} />
          </Field>
          <Field label="Fecha Demo / R1">
            <TextInput type="date" value={form.fecha_demo} onChange={set("fecha_demo")} />
          </Field>
          <Field label="Hora Demo">
            <TextInput type="time" value={form.hora_demo} onChange={set("hora_demo")} />
          </Field>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Crear Lead"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
