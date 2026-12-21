// Puente entre las calculadoras de especialidad y la consulta abierta:
// el resultado se guarda en la sesión del navegador y la consulta lo recoge
// para insertarlo sin transcribir números a mano.
const CLAVE = "medicapp:insercion_clinica";

export function enviarAConsulta(texto, origen = "Calculadora") {
  if (typeof window === "undefined" || !texto) return false;
  window.sessionStorage.setItem(
    CLAVE,
    JSON.stringify({ texto, origen, fecha: new Date().toISOString() })
  );
  return true;
}

export function insercionPendiente() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CLAVE);
    if (!raw) return null;
    const dato = JSON.parse(raw);
    return dato?.texto ? dato : null;
  } catch {
    return null;
  }
}

export function limpiarInsercion() {
  if (typeof window !== "undefined") window.sessionStorage.removeItem(CLAVE);
}