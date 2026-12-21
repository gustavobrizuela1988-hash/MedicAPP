import { base44 } from "@/api/base44Client";

// El centro al que pertenece el usuario que está usando el CRM.
// Se lee una sola vez por sesión y se estampa en cada registro que se crea,
// para que cada cliente del CRM solo vea su propia información.
// El propietario (admin) puede "entrar" a un centro para probarlo: mientras
// esté dentro, sus registros se guardan en ese centro.
const CLAVE_OPERACION = "medicapp:centro_operacion";

let usuario = null;
let cargado = false;

export async function usuarioActual() {
  if (cargado) return usuario;
  try {
    usuario = await base44.auth.me();
  } catch {
    usuario = null;
  }
  cargado = true;
  return usuario;
}

export function centroOperacion() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CLAVE_OPERACION);
    const dato = raw ? JSON.parse(raw) : null;
    return dato?.id ? dato : null;
  } catch {
    return null;
  }
}

export function entrarAlCentro(centro) {
  if (typeof window === "undefined" || !centro?.id) return;
  window.localStorage.setItem(
    CLAVE_OPERACION,
    JSON.stringify({ id: centro.id, nombre: centro.nombre || "" })
  );
  window.dispatchEvent(new Event("medicapp:centro-cambio"));
}

export function salirDelCentro() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CLAVE_OPERACION);
  window.dispatchEvent(new Event("medicapp:centro-cambio"));
}

export function limpiarCentroCache() {
  usuario = null;
  cargado = false;
}

export async function centroIdActual() {
  const user = await usuarioActual();
  const operacion = centroOperacion();
  if (operacion && user?.role === "admin") return operacion.id;
  return user?.centro_id || null;
}

// Filtro para las consultas de datos clínicos: cuando el propietario entra a un
// centro (o el usuario tiene centro asignado) solo se lee la información de ese
// centro, igual que lo vería un usuario real.
export async function filtroCentro() {
  const centroId = await centroIdActual();
  return centroId ? { centro_id: centroId } : {};
}

export async function conCentro(data) {
  const centroId = await centroIdActual();
  return centroId ? { ...data, centro_id: centroId } : data;
}