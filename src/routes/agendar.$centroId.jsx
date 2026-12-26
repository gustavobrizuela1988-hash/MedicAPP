import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck2, CheckCircle2, Clock, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { toISODate } from "@/lib/clinica";

export const Route = createFileRoute("/agendar/$centroId")({
  ssr: false,
  component: AgendarPublico,
});

const HORAS = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"];

function AgendarPublico() {
  const { centroId } = Route.useParams();
  const [centro, setCentro] = useState(null);
  const [especialidades, setEspecialidades] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [confirmado, setConfirmado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({
    especialidad: "",
    medico_id: "",
    fecha_cita: toISODate(new Date()),
    hora_cita: "09:00",
    nombre_completo: "",
    cedula: "",
    telefono: "",
    correo: "",
    motivo: "",
  });

  useEffect(() => {
    (async () => {
      try {
        let c = await base44.entities.Centro.get(centroId);
        if (!c) {
          const all = await base44.entities.Centro.list({ limit: 10 });
          c = (all?.items || []).find((x) => x.estado !== "Suspendido") || (all?.items || [])[0] || null;
        }
        const targetId = c?.id || centroId;
        const [esps, meds] = await Promise.all([
          base44.entities.Especialidad.filter({ centro_id: targetId }, { sort: "orden", limit: 50 }),
          base44.entities.Medico.filter({ centro_id: targetId }, { sort: "nombre_completo", limit: 50 }),
        ]);
        setCentro(c);
        const listEsp = esps?.items || [];
        const listMed = meds?.items || [];
        setEspecialidades(listEsp);
        setMedicos(listMed);
        setForm((f) => ({
          ...f,
          especialidad: listEsp[0]?.nombre || "Medicina General",
          medico_id: listMed[0]?.id || "",
        }));
      } finally {
        setCargando(false);
      }
    })();
  }, [centroId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nombre_completo.trim() || !form.cedula.trim() || !form.telefono.trim()) {
      toast.error("Complete su nombre, cédula y teléfono.");
      return;
    }
    setEnviando(true);
    try {
      const pacPage = await base44.entities.Paciente.filter(
        { centro_id: centroId, cedula: form.cedula.trim() },
        { limit: 1 }
      );
      let paciente = (pacPage?.items || [])[0];
      if (!paciente) {
        paciente = await base44.entities.Paciente.create({
          centro_id: centroId,
          nombre_completo: form.nombre_completo.trim(),
          cedula: form.cedula.trim(),
          telefono: form.telefono.trim(),
          correo: form.correo.trim(),
          activo: true,
        });
      }
      const medico = medicos.find((m) => m.id === form.medico_id);
      const cita = await base44.entities.Cita.create({
        centro_id: centroId,
        paciente_id: paciente.id,
        paciente_nombre: paciente.nombre_completo,
        paciente_telefono: form.telefono.trim(),
        paciente_correo: form.correo.trim(),
        medico_id: medico?.id || "",
        medico_nombre: medico?.nombre_completo || "Por asignar",
        especialidad: form.especialidad,
        fecha_cita: form.fecha_cita,
        hora_cita: form.hora_cita,
        tipo_atencion: "Consulta",
        estado_cita: "Programada",
        notas: form.motivo.trim() || "Agendada desde enlace web 24/7",
      });
      setConfirmado(cita);
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return <div className="grid min-h-screen place-items-center text-[13px] text-muted-foreground">Cargando agenda del centro…</div>;
  }

  if (!centro) {
    const medicosFiltrados = medicos.filter(
    (m) => !form.especialidad || !m.especialidad_principal || m.especialidad_principal === form.especialidad
  );
  const listaMedicos = medicosFiltrados.length > 0 ? medicosFiltrados : medicos;

  return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="surface max-w-md p-8 text-center">
          <CalendarCheck2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Centro no encontrado</h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">Verifica el enlace de agendamiento con tu clínica.</p>
        </div>
      </div>
    );
  }

  const medicosFiltrados = medicos.filter(
    (m) => !form.especialidad || !m.especialidad_principal || m.especialidad_principal === form.especialidad
  );
  const listaMedicos = medicosFiltrados.length > 0 ? medicosFiltrados : medicos;

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
            <Stethoscope className="h-3.5 w-3.5" /> Autoagendamiento 24/7
          </span>
          <h1 className="mt-2 font-heading text-2xl font-semibold">{centro.nombre}</h1>
          <p className="text-[12.5px] text-muted-foreground">{centro.ciudad || centro.tipo}</p>
        </div>

        {confirmado ? (
          <div className="surface space-y-3 p-8 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="text-lg font-semibold">¡Cita agendada con éxito!</h2>
            <p className="text-[13px] text-muted-foreground">
              Te esperamos el <strong>{confirmado.fecha_cita}</strong> a las <strong>{confirmado.hora_cita}</strong> en{" "}
              <strong>{confirmado.especialidad}</strong> ({confirmado.medico_nombre}).
            </p>
          </div>
        ) : (
          <form onSubmit={enviar} className="surface space-y-3.5 p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Especialidad">
                <Select value={form.especialidad} onChange={set("especialidad")}>
                  {especialidades.length > 0 ? (
                    especialidades.map((e) => <option key={e.id} value={e.nombre}>{e.nombre}</option>)
                  ) : (
                    <option value="Medicina General">Medicina General</option>
                  )}
                </Select>
              </Field>
              <Field label="Médico">
                <Select value={form.medico_id} onChange={set("medico_id")}>
                  <option value="">Cualquier médico disponible</option>
                  {listaMedicos.map((m) => <option key={m.id} value={m.id}>{m.nombre_completo}</option>)}
                </Select>
              </Field>
              <Field label="Fecha deseada">
                <TextInput type="date" min={toISODate(new Date())} value={form.fecha_cita} onChange={set("fecha_cita")} required />
              </Field>
              <Field label="Hora">
                <Select value={form.hora_cita} onChange={set("hora_cita")}>
                  {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
                </Select>
              </Field>
              <Field label="Nombre completo del paciente" className="sm:col-span-2">
                <TextInput value={form.nombre_completo} onChange={set("nombre_completo")} placeholder="María Fernanda Rojas" required />
              </Field>
              <Field label="Cédula de identidad">
                <TextInput value={form.cedula} onChange={set("cedula")} placeholder="V-18456321" required />
              </Field>
              <Field label="WhatsApp / Teléfono">
                <TextInput value={form.telefono} onChange={set("telefono")} placeholder="0414-1234567" required />
              </Field>
              <Field label="Correo electrónico (opcional)" className="sm:col-span-2">
                <TextInput type="email" value={form.correo} onChange={set("correo")} placeholder="paciente@correo.com" />
              </Field>
              <Field label="Motivo de consulta (opcional)" className="sm:col-span-2">
                <TextInput value={form.motivo} onChange={set("motivo")} placeholder="Control general / Vacunación" />
              </Field>
            </div>
            <Button type="submit" disabled={enviando} className="w-full">
              <Clock className="h-4 w-4" /> {enviando ? "Confirmando…" : "Confirmar cita"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
