import { base44 } from "@/api/base44Client";
import { conCentro } from "@/lib/centroActual";

// Registro simple de auditoría: quién creó, editó o eliminó un registro clave.
// Nunca debe bloquear una acción clínica, por eso absorbe sus propios errores.
let autor = null;

async function autorActual() {
  if (autor) return autor;
  try {
    const user = await base44.auth.me();
    autor = { nombre: user?.full_name || user?.email || "Usuario", email: user?.email || "" };
  } catch {
    autor = { nombre: "Usuario", email: "" };
  }
  return autor;
}

export async function registrarAuditoria(entidad, accion, detalle, registroId = "") {
  try {
    const quien = await autorActual();
    await base44.entities.Auditoria.create(
      await conCentro({
        entidad,
        accion,
        detalle: String(detalle || "").slice(0, 300),
        registro_id: String(registroId || ""),
        usuario_nombre: quien.nombre,
        usuario_email: quien.email,
      })
    );
  } catch {
    // silencioso a propósito
  }
}