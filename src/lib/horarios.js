export const DIAS_SEMANA = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export const DIAS_ORDEN = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const HORAS_DEFAULT = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
];

export function medicoTieneEspecialidad(medico, especialidad) {
  if (!especialidad) return true;
  const target = String(especialidad).trim().toLowerCase();
  const principal = String(medico?.especialidad_principal || "").trim().toLowerCase();
  if (principal === target) return true;
  const sec = Array.isArray(medico?.especialidades_secundarias) ? medico.especialidades_secundarias : [];
  return sec.some((s) => String(s || "").trim().toLowerCase() === target);
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm || "08:00").split(":").map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

function toHHMM(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function resumenHorarios(bloques = []) {
  if (!Array.isArray(bloques) || bloques.length === 0) return "";
  return bloques.map((b) => `${String(b.dia || "").slice(0, 3)} ${b.inicio}-${b.fin}`).join(" · ");
}

export function horasDisponiblesMedico(medico, fechaIso) {
  const bloques = Array.isArray(medico?.horarios_atencion) ? medico.horarios_atencion : [];
  if (bloques.length === 0) {
    return { atiendeHoy: true, horas: HORAS_DEFAULT, diasAtencion: [] };
  }

  const diasAtencion = Array.from(new Set(bloques.map((b) => b.dia).filter(Boolean)));
  if (!fechaIso) {
    return { atiendeHoy: true, horas: HORAS_DEFAULT, diasAtencion };
  }

  const [y, m, d] = String(fechaIso).split("-").map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  const diaNombre = DIAS_SEMANA[dateObj.getDay()];

  const delDia = bloques.filter((b) => b.dia === diaNombre);
  if (delDia.length === 0) {
    return { atiendeHoy: false, horas: [], diasAtencion, diaNombre };
  }

  const slots = new Set();
  for (const b of delDia) {
    const start = toMinutes(b.inicio || "08:00");
    const end = toMinutes(b.fin || "12:00");
    const step = Math.max(10, Number(b.intervalo) || 30);
    for (let cur = start; cur + step <= end; cur += step) {
      slots.add(toHHMM(cur));
    }
  }

  const horas = Array.from(slots).sort();
  return { atiendeHoy: horas.length > 0, horas, diasAtencion, diaNombre };
}
