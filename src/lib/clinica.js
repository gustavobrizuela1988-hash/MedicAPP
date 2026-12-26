export const CENTRO = {
  nombre: "MedicApp · Centro Clínico",
  rif: "",
  telefono: "",
  instagram: "",
  direccion: "",
};

export const DOC_TIPOS = {
  recipe: { label: "Récipe médico", corto: "Récipe" },
  informe: { label: "Informe médico", corto: "Informe" },
  laboratorio: { label: "Orden de laboratorio / RX / Eco", corto: "Exámenes" },
  reposo: { label: "Justificativo de reposo", corto: "Reposo" },
};

export const ESTADOS_ORDEN = ["Pendiente", "En Preparación", "Parcial", "Entregado"];
export const ETAPAS_TRATAMIENTO = ["Cotizado", "En Evaluación", "Aprobado", "En Ejecución", "Finalizado", "Rechazado"];
export const ESTADOS_CITA = ["Programada", "Confirmada", "Atendida", "Cancelada"];

export function parseFecha(valor) {
  if (!valor) return null;
  const [y, m, d] = String(valor).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function toISODate(date) {
  const d = date instanceof Date ? date : parseFecha(date);
  if (!d) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function fmtFecha(valor) {
  const d = parseFecha(valor);
  return d ? d.toLocaleDateString("es-VE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
}

export function fmtFechaLarga(valor) {
  const d = parseFecha(valor);
  return d
    ? d.toLocaleDateString("es-VE", { day: "2-digit", month: "long", year: "numeric" })
    : "—";
}

export function addDays(valor, dias) {
  const d = parseFecha(valor);
  if (!d) return null;
  const out = new Date(d);
  out.setDate(out.getDate() + Number(dias || 0));
  return out;
}

export function edadDetalle(fechaNacimiento) {
  const d = parseFecha(fechaNacimiento);
  if (!d) return { texto: "—", anios: null, meses: null };
  const hoy = new Date();
  let meses = (hoy.getFullYear() - d.getFullYear()) * 12 + (hoy.getMonth() - d.getMonth());
  if (hoy.getDate() < d.getDate()) meses -= 1;
  meses = Math.max(0, meses);
  if (meses < 24) return { texto: `${meses} ${meses === 1 ? "mes" : "meses"}`, anios: Math.floor(meses / 12), meses };
  return { texto: `${Math.floor(meses / 12)} años`, anios: Math.floor(meses / 12), meses };
}

export function calcIMC(peso, talla) {
  const p = Number(peso);
  const t = Number(talla);
  if (!p || !t) return null;
  return Math.round((p / Math.pow(t / 100, 2)) * 10) / 10;
}

export function calcFPP(fum) {
  const inicio = parseFecha(fum);
  if (!inicio) return null;
  return addDays(inicio, 280);
}

export function calcSDG(fum) {
  const inicio = parseFecha(fum);
  if (!inicio) return "";
  const dias = Math.floor((new Date().setHours(0, 0, 0, 0) - inicio.getTime()) / 86400000);
  if (dias < 0) return "";
  return `${Math.floor(dias / 7)} sem ${dias % 7} d`;
}

// Convierte un color #RRGGBB a los canales HSL que usan los tokens del tema.
export function hexAHsl(hex) {
  const limpio = String(hex || "").replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(limpio)) return null;
  const r = parseInt(limpio.slice(0, 2), 16) / 255;
  const g = parseInt(limpio.slice(2, 4), 16) / 255;
  const b = parseInt(limpio.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function money(valor) {
  return new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(valor || 0)
  );
}

export function parseCampos(campos = []) {
  return (campos || [])
    .map((raw) => {
      const [clave, etiqueta, tipo, opciones] = String(raw).split("|");
      if (!clave || !etiqueta) return null;
      return {
        clave: clave.trim(),
        etiqueta: etiqueta.trim(),
        tipo: (tipo || "texto").trim(),
        opciones: opciones ? opciones.split(",").map((o) => o.trim()).filter(Boolean) : [],
      };
    })
    .filter(Boolean);
}

export function parseDocumentos(documentos = []) {
  return (documentos || [])
    .map((raw) => {
      const [tipo, fecha] = String(raw).split("::");
      if (!DOC_TIPOS[tipo]) return null;
      return { tipo, label: DOC_TIPOS[tipo].label, fecha: fecha || "" };
    })
    .filter(Boolean);
}

export function renderPlantilla(plantilla, variables) {
  let out = Object.entries(variables).reduce(
    (texto, [clave, valor]) => texto.replaceAll(`{${clave}}`, valor || ""),
    plantilla || ""
  );
  // Si no hay teléfono configurado, evitar dejar "Para confirmar escriba a ." incompleto
  out = out
    .replace(/Para confirmar escriba a\s*\.\s*$/i, "Para confirmar su asistencia, responda a este mensaje.")
    .replace(/Para confirmar escriba a\s*$/i, "Para confirmar su asistencia, responda a este mensaje.")
    .replace(/\s{2,}/g, " ")
    .trim();
  return out;
}

export function waLink(telefono, mensaje) {
  let numero = String(telefono || "").replace(/\D/g, "");
  if (!numero) return null;
  if (numero.startsWith("0")) numero = `58${numero.slice(1)}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export async function nextCode(entityApi, campo, prefijo, digits = 3) {
  const page = await entityApi.list({ sort: "-created_date", limit: 300 });
  const items = page?.items || page || [];
  let max = 0;
  items.forEach((r) => {
    const m = String(r[campo] || "").match(/(\d+)\s*$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return `${prefijo}-${String(max + 1).padStart(digits, "0")}`;
}

export const PLANTILLA_WHATSAPP_DEFAULT = `Hola {PACIENTE}, le saluda {MEDICO}. Le recordamos su cita de {ESPECIALIDAD} el {FECHA} a las {HORA} ({TIPO}). {NOTAS} Para confirmar su asistencia, responda a este mensaje.`;