import { base44 } from "@/api/base44Client";
import { centroIdActual } from "@/lib/centroActual";

export async function asignarCentroAUsuario({ data }) {
  const user = await base44.auth.me();
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Solo el propietario puede asignar centros."), { status: 403 });
  }
  return base44.entities.User.update(data.userId, { centro_id: data.centroId || "" });
}

async function crearFichaMedico({ centroId, nombre, mpps, cargo }) {
  if (cargo !== "Médico" || !nombre) return;
  const existentes = await base44.entities.Medico.filter(
    { centro_id: centroId, nombre_completo: nombre },
    { limit: 1 }
  );
  if ((existentes?.items || []).length) return;
  await base44.entities.Medico.create({
    centro_id: centroId,
    nombre_completo: nombre,
    colegiatura_mpps: mpps || "",
    activo: true,
  });
}

export async function crearUsuarioCentro({ data }) {
  const user = await base44.auth.me();
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Solo el propietario puede crear usuarios."), { status: 403 });
  }
  const email = data.email.trim().toLowerCase();
  const password = String(data.password || "Medic2026!").trim() || "Medic2026!";
  const page = await base44.entities.User.list({ limit: 500 });
  const lista = page?.items || page || [];
  let creado = lista.find((u) => String(u.email || "").toLowerCase() === email);
  if (!creado) {
    creado = await base44.entities.User.create({
      email,
      password,
      full_name: data.nombre || email.split("@")[0],
      role: "user",
      cargo: data.cargo || "Administrador",
      mpps: data.mpps || "",
      permisos: Array.isArray(data.permisos) ? data.permisos : undefined,
      centro_id: data.centroId,
    });
  } else {
    await base44.entities.User.update(creado.id, {
      centro_id: data.centroId,
      password,
      ...(data.nombre ? { full_name: data.nombre } : {}),
      ...(data.cargo ? { cargo: data.cargo } : {}),
      ...(data.mpps ? { mpps: data.mpps } : {}),
      ...(Array.isArray(data.permisos) ? { permisos: data.permisos } : {}),
    });
  }
  await crearFichaMedico({
    centroId: data.centroId,
    nombre: data.nombre,
    mpps: data.mpps,
    cargo: data.cargo,
  });
  return { ok: true, userId: creado.id, email, password };
}

export async function actualizarUsuarioCentro({ data }) {
  const user = await base44.auth.me();
  const objetivo = await base44.entities.User.get(data.userId);
  if (!objetivo) throw new Error("Usuario no encontrado.");
  const centroId = data.centroId || objetivo.centro_id || "";
  const esPropietario = user?.role === "admin";

  if (!esPropietario) {
    if (!centroId || centroId !== user?.centro_id) {
      throw Object.assign(new Error("Ese usuario no pertenece a su centro."), { status: 403 });
    }
    const centro = await base44.entities.Centro.get(centroId);
    const correo = String(user?.email || "").toLowerCase();
    const esAdminCentro =
      user?.cargo === "Administrador" || String(centro?.admin_email || "").toLowerCase() === correo;
    if (!esAdminCentro) {
      throw Object.assign(new Error("Solo el responsable del centro puede editar a su equipo."), { status: 403 });
    }
    if (objetivo.role === "admin") {
      throw Object.assign(new Error("No puede editar la cuenta del propietario."), { status: 403 });
    }
  }

  const cambios = {};
  if (data.nombre !== undefined) cambios.full_name = data.nombre;
  if (data.cargo !== undefined) cambios.cargo = data.cargo;
  if (data.mpps !== undefined) cambios.mpps = data.mpps;
  if (Array.isArray(data.permisos)) cambios.permisos = data.permisos;
  if (esPropietario && data.centroId !== undefined) cambios.centro_id = data.centroId;
  if (!Object.keys(cambios).length) return { ok: true };

  await base44.entities.User.update(data.userId, cambios);
  return { ok: true };
}

export async function listarEquipoCentro() {
  const centroId = await centroIdActual();
  if (!centroId) return [];
  const page = await base44.entities.User.list({ limit: 500 });
  const lista = page?.items || page || [];
  return lista
    .filter((u) => u.centro_id === centroId)
    .map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name || "",
      role: u.role,
      cargo: u.cargo || "",
      mpps: u.mpps || "",
      permisos: Array.isArray(u.permisos) ? u.permisos : null,
    }));
}

export async function invitarUsuarioCentro({ data }) {
  const user = await base44.auth.me();
  const centroId = await centroIdActual();
  if (!centroId) {
    throw Object.assign(new Error("Su usuario no está vinculado a un centro."), { status: 403 });
  }
  const centro = await base44.entities.Centro.get(centroId);
  const correo = String(user?.email || "").toLowerCase();
  const esResponsable =
    user?.role === "admin" ||
    user?.cargo === "Administrador" ||
    String(centro?.admin_email || "").toLowerCase() === correo;
  if (!esResponsable) {
    throw Object.assign(new Error("Solo el responsable del centro puede invitar usuarios."), { status: 403 });
  }

  const email = data.email.trim().toLowerCase();
  const password = String(data.password || "Medic2026!").trim() || "Medic2026!";
  const page = await base44.entities.User.list({ limit: 500 });
  const lista = page?.items || page || [];
  const existente = lista.find((u) => String(u.email || "").toLowerCase() === email);
  if (existente) {
    await base44.entities.User.update(existente.id, {
      centro_id: centroId,
      password,
      ...(data.nombre ? { full_name: data.nombre } : {}),
      ...(data.cargo ? { cargo: data.cargo } : {}),
      ...(data.mpps ? { mpps: data.mpps } : {}),
      ...(Array.isArray(data.permisos) ? { permisos: data.permisos } : {}),
    });
  } else {
    await base44.entities.User.create({
      email,
      password,
      full_name: data.nombre || email.split("@")[0],
      role: "user",
      cargo: data.cargo || "Recepción",
      mpps: data.mpps || "",
      permisos: Array.isArray(data.permisos) ? data.permisos : undefined,
      centro_id: centroId,
    });
  }
  await crearFichaMedico({ centroId, nombre: data.nombre, mpps: data.mpps, cargo: data.cargo });
  return { ok: true, email, password };
}

export async function enviarRecordatorioCorreo({ data }) {
  const rec = await base44.entities.Recordatorio.get(data.recordatorioId);
  if (!rec?.correo) return { ok: false, error: "El paciente no tiene correo registrado." };
  await base44.entities.Recordatorio.update(rec.id, {
    estado: "Enviado",
    canal: "Correo",
    enviado_en: new Date().toISOString(),
    intentos: Number(rec.intentos || 0) + 1,
  });
  return { ok: true };
}
