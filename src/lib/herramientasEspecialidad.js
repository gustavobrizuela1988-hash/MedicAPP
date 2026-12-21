export const MEDICAMENTOS_PEDIATRICOS = [
  {
    id: "acetaminofen",
    nombre: "Acetaminofén (paracetamol)",
    presentacion: "Jarabe 120 mg / 5 ml",
    concentracion: 24,
    unidad: "dosis",
    dosisMin: 10,
    dosisMax: 15,
    intervalo: 6,
    intervaloTexto: "cada 4 a 6 horas",
    maxDosis: 1000,
    maxDiaKg: 75,
    maxDiaMg: 4000,
  },
  {
    id: "ibuprofeno",
    nombre: "Ibuprofeno",
    presentacion: "Suspensión 100 mg / 5 ml",
    concentracion: 20,
    unidad: "dosis",
    dosisMin: 5,
    dosisMax: 10,
    intervalo: 8,
    intervaloTexto: "cada 6 a 8 horas",
    maxDosis: 400,
    maxDiaKg: 40,
    edadMinima: 6,
  },
  {
    id: "amoxicilina",
    nombre: "Amoxicilina",
    presentacion: "Suspensión 250 mg / 5 ml",
    concentracion: 50,
    unidad: "dia",
    dosisMin: 25,
    dosisMax: 50,
    intervalo: 8,
    intervaloTexto: "cada 8 horas",
    maxDiaKg: 100,
    maxDiaMg: 3000,
  },
  {
    id: "amoxclav",
    nombre: "Amoxicilina / ácido clavulánico",
    presentacion: "Suspensión 400/57 mg / 5 ml",
    concentracion: 80,
    unidad: "dia",
    dosisMin: 25,
    dosisMax: 45,
    intervalo: 12,
    intervaloTexto: "cada 12 horas",
    maxDiaKg: 90,
  },
  {
    id: "azitromicina",
    nombre: "Azitromicina",
    presentacion: "Suspensión 200 mg / 5 ml",
    concentracion: 40,
    unidad: "dia",
    dosisMin: 10,
    dosisMax: 10,
    intervalo: 24,
    intervaloTexto: "cada 24 horas",
    maxDiaKg: 10,
  },
  {
    id: "prednisolona",
    nombre: "Prednisolona",
    presentacion: "Solución 15 mg / 5 ml",
    concentracion: 3,
    unidad: "dia",
    dosisMin: 1,
    dosisMax: 2,
    intervalo: 24,
    intervaloTexto: "cada 24 horas",
    maxDiaMg: 60,
  },
  {
    id: "metronidazol",
    nombre: "Metronidazol",
    presentacion: "Suspensión 250 mg / 5 ml",
    concentracion: 50,
    unidad: "dia",
    dosisMin: 20,
    dosisMax: 30,
    intervalo: 8,
    intervaloTexto: "cada 8 horas",
    maxDiaMg: 1500,
  },
  {
    id: "trimetoprim",
    nombre: "Trimetoprim / sulfametoxazol",
    presentacion: "Suspensión 40/200 mg / 5 ml (TMP)",
    concentracion: 8,
    unidad: "dia",
    dosisMin: 8,
    dosisMax: 12,
    intervalo: 12,
    intervaloTexto: "cada 12 horas",
    maxDiaMg: 320,
    edadMinima: 2,
  },
  {
    id: "cetirizina",
    nombre: "Cetirizina",
    presentacion: "Solución 5 mg / 5 ml",
    concentracion: 1,
    unidad: "dia",
    dosisMin: 0.25,
    dosisMax: 0.25,
    intervalo: 24,
    intervaloTexto: "cada 24 horas",
    maxDiaMg: 10,
    edadMinima: 6,
  },
];

export const redondear = (n, dec = 1) => {
  const p = Math.pow(10, dec);
  const v = Number(n);
  return Math.round((Number.isFinite(v) ? v : 0) * p) / p;
};

// Peso estimado por edad (fórmulas tipo APLS) para cuando no se puede pesar al paciente.
export function estimarPeso(edadMeses) {
  const m = Number(edadMeses);
  if (!m || m <= 0) return null;
  if (m < 12) return redondear((m + 9) / 2);
  const anios = m / 12;
  if (anios <= 5) return redondear(2 * (anios + 4));
  if (anios <= 12) return redondear(3 * anios + 7);
  return null;
}

export function calcularDosis(med, pesoKg, edadMeses) {
  const peso = Number(pesoKg);
  if (!med || !peso || peso <= 0) return null;

  const tomas = Math.max(1, Math.round(24 / med.intervalo));
  const porToma = med.unidad === "dia" ? 1 / tomas : 1;

  const mgMinBruto = med.dosisMin * peso * porToma;
  const mgMaxBruto = med.dosisMax * peso * porToma;
  const tope = med.maxDosis || null;

  const mgMin = tope ? Math.min(mgMinBruto, tope) : mgMinBruto;
  const mgMax = tope ? Math.min(mgMaxBruto, tope) : mgMaxBruto;

  const mgDia = mgMax * tomas;
  const alertas = [];

  if (med.edadMinima && Number(edadMeses) > 0 && Number(edadMeses) < med.edadMinima) {
    alertas.push(`No recomendado en menores de ${med.edadMinima} meses.`);
  }
  if (med.maxDiaKg && mgDia > med.maxDiaKg * peso + 0.01) {
    alertas.push(`Supera el tope de ${med.maxDiaKg} mg/kg/día (${redondear(med.maxDiaKg * peso)} mg/día).`);
  }
  if (med.maxDiaMg && mgDia > med.maxDiaMg) {
    alertas.push(`Supera el tope diario de ${med.maxDiaMg} mg.`);
  }
  if (tope && mgMaxBruto > tope) {
    alertas.push(`Ajustado a la dosis máxima de ${tope} mg por toma.`);
  }

  return {
    tomas,
    mgMin,
    mgMax,
    mlMin: mgMin / med.concentracion,
    mlMax: mgMax / med.concentracion,
    mgDia,
    mlDia: mgMax * tomas / med.concentracion,
    alertas,
  };
}

export const HERRAMIENTAS = {
  dosis: {
    titulo: "Dosis pediátrica por peso y edad",
    desc: "mg/kg por toma, volumen a administrar y topes de seguridad.",
  },
  gestacion: {
    titulo: "Edad gestacional y FPP",
    desc: "Semanas de gestación, fecha probable de parto y trimestre.",
  },
  antropometria: {
    titulo: "IMC y superficie corporal",
    desc: "Índice de masa corporal, clasificación y superficie corporal.",
  },
};

export function herramientasDe(nombre) {
  const n = String(nombre || "").toLowerCase();
  const tools = [];
  if (n.includes("pediatr") || n.includes("neonat")) tools.push("dosis");
  if (n.includes("gineco") || n.includes("obstet")) tools.push("gestacion");
  tools.push("antropometria");
  return tools;
}