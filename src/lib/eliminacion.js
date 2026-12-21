import { base44 } from "@/api/base44Client";
import { invalidarCatalogo } from "@/lib/catalogo";
import { registrarAuditoria } from "@/lib/auditoria";

const ENTIDADES_CENTRO = [
  "User",
  "Paciente",
  "Cita",
  "Consulta",
  "Orden",
  "Tratamiento",
  "Recordatorio",
  "Seguimiento",
  "Medico",
  "Especialidad",
  "Movimiento",
  "Configuracion",
  "Inventario",
  "Tarifa",
  "Auditoria",
];

const ENTIDADES_PACIENTE = [
  "Consulta",
  "Cita",
  "Orden",
  "Tratamiento",
  "Recordatorio",
  "Seguimiento",
];

export async function eliminarCentroCompleto(centro) {
  if (!centro?.id) return;
  for (const entidad of ENTIDADES_CENTRO) {
    await base44.entities[entidad].deleteMany({ centro_id: centro.id });
  }
  await base44.entities.Centro.delete(centro.id);
  invalidarCatalogo();
}

export async function eliminarPacienteCompleto(paciente) {
  if (!paciente?.id) return;
  for (const entidad of ENTIDADES_PACIENTE) {
    await base44.entities[entidad].deleteMany({ paciente_id: paciente.id });
  }
  await base44.entities.Paciente.delete(paciente.id);
  await registrarAuditoria(
    "Paciente",
    "Eliminar",
    `Paciente y su historial eliminados: ${paciente.nombre_completo || paciente.id}`,
    paciente.id
  );
  invalidarCatalogo();
}

export async function eliminarUsuarioPorId(userId) {
  if (!userId) return;
  const u = await base44.entities.User.get(userId);
  if (u?.role === "admin") {
    throw new Error("No se puede eliminar la cuenta del propietario.");
  }
  await base44.entities.User.delete(userId);
}
