import { base44 } from "@/api/base44Client";
import { MODULOS, MODULO_IDS } from "@/lib/modulos";

// Precios de los módulos que el propietario cobra a cada centro. El catálogo
// base vive en lib/modulos.js y el propietario puede cambiarlo desde la base
// de clientes; los cambios se guardan en la entidad Plan.
let cache = null;
let enCurso = null;

export function invalidarPlanes() {
  cache = null;
  enCurso = null;
}

const base = () =>
  MODULO_IDS.map((codigo) => ({
    codigo,
    nombre: MODULOS[codigo].nombre,
    resumen: MODULOS[codigo].resumen,
    precio: MODULOS[codigo].precio,
  }));

export async function cargarPlanes() {
  if (cache) return cache;
  if (enCurso) return enCurso;

  enCurso = base44.entities.Plan.list("-created_date", 20)
    .then((page) => {
      const guardados = page?.items || page || [];
      const porCodigo = new Map(guardados.map((p) => [p.codigo, p]));
      cache = base().map((plan) => {
        const guardado = porCodigo.get(plan.codigo);
        if (!guardado) return plan;
        return {
          ...plan,
          id: guardado.id,
          nombre: guardado.nombre || plan.nombre,
          resumen: guardado.resumen || plan.resumen,
          precio: Number(guardado.precio) || 0,
        };
      });
      return cache;
    })
    .catch(() => {
      cache = base();
      return cache;
    })
    .finally(() => {
      enCurso = null;
    });

  return enCurso;
}

export async function guardarPlan({ id, codigo, nombre, resumen, precio }) {
  const payload = {
    codigo,
    nombre,
    resumen,
    precio: Number(precio) || 0,
  };
  const guardado = id
    ? await base44.entities.Plan.update(id, payload)
    : await base44.entities.Plan.create(payload);
  invalidarPlanes();
  return guardado;
}

export function precioDe(planes, codigo) {
  const plan = (planes || []).find((p) => p.codigo === codigo);
  return plan ? plan.precio : 0;
}