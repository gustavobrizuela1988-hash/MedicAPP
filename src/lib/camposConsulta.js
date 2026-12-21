import { calcFPP, calcSDG, fmtFecha } from "@/lib/clinica";

export function camposEspecialidad(consulta) {
  const nombre = String(consulta?.especialidad || "").toLowerCase();
  const out = [];
  const push = (label, value) => {
    if (value === null || value === undefined || String(value).trim() === "") return;
    out.push({ label, value: String(value) });
  };

  if (nombre.includes("gineco") || nombre.includes("obstet")) {
    push("FUM", consulta.fum ? fmtFecha(consulta.fum) : "");
    push("FPP", consulta.fum ? fmtFecha(calcFPP(consulta.fum)) : "");
    push("SDG", consulta.fum ? calcSDG(consulta.fum) : "");
    push("Fórmula obstétrica (G/P/A/C)", consulta.formula_obstetrica);
    push("Hallazgos ecográficos", consulta.hallazgos_ecograficos);
    push("Hallazgos citológicos", consulta.hallazgos_citologicos);
  }
  if (nombre.includes("podolog")) {
    push("Pie afectado", consulta.pie_afectado);
    push("Nivel de riesgo podológico", consulta.riesgo_podologico);
    push("Hallazgos ungueales", consulta.hallazgos_ungueales);
    push("Hallazgos dérmicos", consulta.hallazgos_dermicos);
    push("Hallazgos biomecánicos", consulta.hallazgos_biomecanicos);
  }
  if (nombre.includes("odontolog")) {
    push("Pieza dental", consulta.pieza_dental);
    push("Diagnóstico periodontal", consulta.diagnostico_periodontal);
    push("Diagnóstico endodóntico", consulta.diagnostico_endodontico);
    push("Procedimiento realizado", consulta.procedimiento_realizado);
  }
  if (nombre.includes("pediatr")) {
    push("Perímetro cefálico", consulta.perimetro_cefalico ? `${consulta.perimetro_cefalico} cm` : "");
    push("Percentil / curva", consulta.percentil);
    push("Estado de vacunación", consulta.estado_vacunacion);
    push("Representante / tutor", consulta.representante);
  }
  (consulta.campos_personalizados || []).forEach((raw) => {
    const [label, ...resto] = String(raw).split(":");
    push(label.trim(), resto.join(":").trim());
  });
  return out;
}

export function signosVitales(consulta) {
  const out = [];
  const push = (label, value, unidad = "") => {
    if (value === null || value === undefined || value === "") return;
    out.push({ label, value: `${value}${unidad}` });
  };
  push("Tensión arterial", consulta.tension_arterial, " mmHg");
  push("Frec. cardíaca", consulta.frecuencia_cardiaca, " lpm");
  push("Frec. respiratoria", consulta.frecuencia_respiratoria, " rpm");
  push("Temperatura", consulta.temperatura, " °C");
  push("Saturación O₂", consulta.saturacion, " %");
  push("Peso", consulta.peso_kg, " kg");
  push("Talla", consulta.talla_cm, " cm");
  push("IMC", consulta.imc, " kg/m²");
  return out;
}