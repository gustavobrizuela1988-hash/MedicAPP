// Descargas de respaldo: CSV para revisar en Excel y JSON para restaurar.

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

const celda = (valor) => {
  const texto = valor === null || valor === undefined ? "" : String(valor);
  return `"${texto.replace(/"/g, '""')}"`;
};

// columnas: [{ clave, titulo }]
export function descargarCSV(nombre, filas, columnas) {
  const encabezado = columnas.map((c) => celda(c.titulo)).join(";");
  const cuerpo = filas.map((f) => columnas.map((c) => celda(f[c.clave])).join(";"));
  descargar(`${nombre}-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${[encabezado, ...cuerpo].join("\r\n")}`, "text/csv;charset=utf-8");
}

export function descargarJSON(nombre, data) {
  descargar(
    `${nombre}-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(data, null, 2),
    "application/json"
  );
}

export const COLUMNAS_PACIENTES = [
  { clave: "codigo", titulo: "Código" },
  { clave: "nombre_completo", titulo: "Paciente" },
  { clave: "cedula", titulo: "Cédula" },
  { clave: "fecha_nacimiento", titulo: "Nacimiento" },
  { clave: "sexo", titulo: "Sexo" },
  { clave: "telefono", titulo: "Teléfono" },
  { clave: "correo", titulo: "Correo" },
  { clave: "alergias_criticas", titulo: "Alergias" },
];

export const COLUMNAS_CITAS = [
  { clave: "fecha_cita", titulo: "Fecha" },
  { clave: "hora_cita", titulo: "Hora" },
  { clave: "paciente_nombre", titulo: "Paciente" },
  { clave: "paciente_telefono", titulo: "Teléfono" },
  { clave: "especialidad", titulo: "Especialidad" },
  { clave: "medico_nombre", titulo: "Médico" },
  { clave: "tipo_atencion", titulo: "Tipo" },
  { clave: "estado_cita", titulo: "Estado" },
];

export const COLUMNAS_TRATAMIENTOS = [
  { clave: "paciente_nombre", titulo: "Paciente" },
  { clave: "descripcion_tratamiento", titulo: "Tratamiento" },
  { clave: "etapa", titulo: "Etapa" },
  { clave: "monto_total", titulo: "Monto" },
  { clave: "monto_abonado", titulo: "Abonado" },
  { clave: "fecha_inicio", titulo: "Inicio" },
  { clave: "medico_nombre", titulo: "Médico" },
];