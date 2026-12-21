import { base44 } from "@/api/base44Client";
import { centroIdActual, filtroCentro, usuarioActual } from "@/lib/centroActual";

// Datos de referencia (pacientes, médicos, especialidades, configuración y centro)
// compartidos entre pantallas. Se guardan un minuto en memoria para que navegar
// entre Agenda, Panel, Consultas o Tratamientos no repita las mismas consultas
// y no se agote el límite de peticiones de la plataforma.
const TTL = 60000;
const cache = new Map();
const enCurso = new Map();

export function invalidarCatalogo() {
  cache.clear();
}

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

function esLimiteDeTasa(error) {
  const texto = `${error?.status || ""} ${error?.message || error || ""}`.toLowerCase();
  return (
    texto.includes("429") ||
    texto.includes("rate limit") ||
    texto.includes("too many requests") ||
    texto.includes("límite de") ||
    texto.includes("limite de")
  );
}

// Reintento suave: si la plataforma responde con límite de solicitudes,
// esperamos y volvemos a intentar en lugar de dejar la pantalla en blanco.
export async function conReintento(tarea, intentos = 3) {
  let ultimoError;
  for (let i = 0; i < intentos; i += 1) {
    try {
      return await tarea();
    } catch (error) {
      ultimoError = error;
      if (!esLimiteDeTasa(error) || i === intentos - 1) throw error;
      await esperar(700 * Math.pow(2, i));
    }
  }
  throw ultimoError;
}

function cacheado(clave, cargar) {
  const guardado = cache.get(clave);
  if (guardado && Date.now() - guardado.t < TTL) return Promise.resolve(guardado.valor);
  if (enCurso.has(clave)) return enCurso.get(clave);

  const peticion = conReintento(cargar)
    .then((valor) => {
      cache.set(clave, { t: Date.now(), valor });
      enCurso.delete(clave);
      return valor;
    })
    .catch((error) => {
      enCurso.delete(clave);
      throw error;
    });

  enCurso.set(clave, peticion);
  return peticion;
}

const items = (page) => page?.items || [];

// Para cálculos y listados costosos: mismo resultado durante un minuto aunque
// la pantalla se vuelva a montar, cambie de pestaña o el preview recargue.
export function datosConCache(clave, cargar) {
  return cacheado(clave, cargar);
}

export const catalogo = {
  pacientes: () =>
    cacheado("pacientes", async () => {
      const filtro = await filtroCentro();
      return items(await base44.entities.Paciente.filter(filtro, { sort: "nombre_completo", limit: 500 }));
    }),
  medicos: () =>
    cacheado("medicos", async () => {
      const filtro = await filtroCentro();
      return items(await base44.entities.Medico.filter(filtro, { sort: "nombre_completo", limit: 200 }));
    }),
  especialidades: () =>
    cacheado("especialidades", async () => {
      const filtro = await filtroCentro();
      return items(await base44.entities.Especialidad.filter(filtro, { sort: "orden", limit: 100 }));
    }),
  configuracion: () =>
    cacheado("configuracion", async () => {
      const centroId = await centroIdActual();
      // El propietario fuera de un centro ve la marca del CRM, no la de un cliente.
      if (!centroId) {
        const user = await usuarioActual();
        if (user?.role === "admin") return null;
      }
      const page = await base44.entities.Configuracion.filter({ clave: "principal" }, { limit: 50 });
      const lista = items(page);
      if (!lista.length) return null;
      return (centroId && lista.find((c) => c.centro_id === centroId)) || lista[0];
    }),
  centro: (centroId) =>
    cacheado(`centro:${centroId}`, async () => {
      if (!centroId) return null;
      const page = await base44.entities.Centro.filter({ id: centroId }, { limit: 1 });
      return items(page)[0] || null;
    }),
};