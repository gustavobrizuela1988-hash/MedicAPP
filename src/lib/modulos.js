// Catálogo de módulos que el propietario del CRM ofrece a cada centro asistencial.
// Cada módulo habilita un conjunto de funciones dentro del CRM del cliente y tiene
// un precio mensual de referencia que el propietario puede ajustar por centro.

export const TIPOS_CENTRO = ["Consultorio", "Clínica", "Hospital", "Doctor independiente", "Laboratorio", "Otro"];
export const ESTADOS_CENTRO = ["Prueba", "Activo", "Suspendido"];

// Funciones del personal dentro de un centro. Se guardan en el campo "cargo"
// del usuario y sirven para identificarlo en las pantallas.
export const CARGOS = ["Administrador", "Médico", "Recepción", "Enfermería", "Laboratorio", "Imágenes", "Facturación", "Otro"];

export const FEATURES = {
  panel: "Panel ejecutivo",
  pacientes: "Pacientes",
  consultas: "Historia clínica",
  agenda: "Agenda de citas",
  recordatorios: "Recordatorios y asistencia",
  ordenes: "Órdenes y farmacia",
  tratamientos: "Tratamientos y presupuestos",
  medicos: "Médicos",
  especialidades: "Especialidades",
  equipo: "Equipo y accesos",
  reportes: "Reportes de producción",
  finanzas: "Ingresos y egresos",
  ajustes: "Ajustes del centro",
};

export const MODULOS = {
  consultorio: {
    id: "consultorio",
    nombre: "Consultorio Esencial",
    precio: 29,
    resumen: "Un profesional o consultorio pequeño: agenda, historia clínica, equipo y documentos.",
    features: ["panel", "pacientes", "consultas", "agenda", "recordatorios", "equipo", "finanzas", "ajustes"],
  },
  clinica: {
    id: "clinica",
    nombre: "Clínica Integral",
    precio: 59,
    resumen: "Varios médicos y especialidades, farmacia, presupuestos, control de órdenes y equipo.",
    features: [
      "panel", "pacientes", "consultas", "agenda", "recordatorios",
      "ordenes", "tratamientos", "medicos", "especialidades", "equipo", "finanzas", "ajustes",
    ],
  },
  hospital: {
    id: "hospital",
    nombre: "Hospital / Red",
    precio: 99,
    resumen: "Todo lo de Clínica Integral más reportes de producción, equipo ilimitado y tablero directivo.",
    features: [
      "panel", "pacientes", "consultas", "agenda", "recordatorios",
      "ordenes", "tratamientos", "medicos", "especialidades", "equipo", "reportes", "finanzas", "ajustes",
    ],
  },
};

export const MODULO_IDS = Object.keys(MODULOS);

export const TODAS_LAS_FEATURES = Array.from(
  new Set(Object.values(MODULOS).flatMap((m) => m.features))
);

export const PERMISOS_POR_CARGO = {
  Administrador: TODAS_LAS_FEATURES,
  Médico: ["panel", "pacientes", "consultas", "agenda", "recordatorios", "ordenes", "tratamientos"],
  Recepción: ["panel", "pacientes", "agenda", "recordatorios"],
  Enfermería: ["panel", "pacientes", "consultas", "agenda", "recordatorios"],
  Laboratorio: ["panel", "pacientes", "ordenes"],
  Imágenes: ["panel", "pacientes", "ordenes"],
  Facturación: ["panel", "pacientes", "tratamientos", "finanzas"],
  Otro: ["panel", "pacientes", "agenda"],
};

export function permisosPorCargo(cargo, modulo) {
  const base = PERMISOS_POR_CARGO[cargo] || PERMISOS_POR_CARGO.Otro;
  const delModulo = featuresDe(modulo);
  return delModulo.filter((f) => base.includes(f));
}

export function featuresDe(modulo) {
  return MODULOS[modulo]?.features || TODAS_LAS_FEATURES;
}

export function nombreModulo(modulo) {
  return MODULOS[modulo]?.nombre || "Sin módulo";
}

export function precioModulo(modulo) {
  return MODULOS[modulo]?.precio || 0;
}

export function funcionesDe(modulo) {
  return (MODULOS[modulo]?.features || []).map((f) => FEATURES[f]).filter(Boolean);
}