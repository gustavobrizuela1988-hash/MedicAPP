// Catálogo de especialidades que el propietario puede asignar a un centro o subcuenta.
// Al crear el centro se generan sus plantillas clínicas con esta lista.

export const ESPECIALIDADES_BASE = [
  "Medicina General",
  "Pediatría",
  "Ginecología y Obstetricia",
  "Cardiología",
  "Dermatología",
  "Odontología",
  "Podología",
  "Traumatología",
  "Medicina Interna",
  "Neurología",
  "Oftalmología",
  "Otorrinolaringología",
  "Psicología",
  "Psiquiatría",
  "Nutrición",
  "Fisioterapia",
  "Endocrinología",
  "Gastroenterología",
  "Urología",
  "Neumología",
  "Reumatología",
  "Alergología",
  "Cirugía General",
  "Nefrología",
  "Oncología",
  "Infectología",
];

export function especialidadesDelCentro(centro) {
  if (!centro) return [];
  if (centro.todas_especialidades) return ESPECIALIDADES_BASE;
  return Array.isArray(centro.especialidades) ? centro.especialidades : [];
}

export function resumenEspecialidades(centro) {
  if (centro?.todas_especialidades) return "Todas las especialidades";
  const lista = especialidadesDelCentro(centro);
  if (lista.length === 0) return "Sin especialidades definidas";
  if (lista.length <= 3) return lista.join(" · ");
  return `${lista.slice(0, 3).join(" · ")} +${lista.length - 3}`;
}