import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, KeyRound, Pencil, Trash2, UserPlus, Users2 } from "lucide-react";
import { eliminarUsuarioPorId } from "@/lib/eliminacion";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/ui/password-input";
import CambiarClaveDialog from "@/components/auth/CambiarClaveDialog";
import { actualizarUsuarioCentro, invitarUsuarioCentro, listarEquipoCentro } from "@/lib/plataforma-fns";
import { useAuth } from "@/lib/AuthContext";
import useCentroActivo from "@/hooks/useCentroActivo";
import { CARGOS, FEATURES, featuresDe, nombreModulo, permisosPorCargo } from "@/lib/modulos";

export const Route = createFileRoute("/_authed/equipo")({ component: Equipo });

function Equipo() {
  const { user, isLoadingAuth } = useAuth();
  const { centro, cargando: cargandoCentro } = useCentroActivo();
  const [miembros, setMiembros] = useState([]);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("Medic2026!");
  const [nombre, setNombre] = useState("");
  const [cargo, setCargo] = useState("Recepción");
  const [permisos, setPermisos] = useState(() => permisosPorCargo("Recepción", centro?.modulo));
  const [mpps, setMpps] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [claveTarget, setClaveTarget] = useState(null);
  const [editPermisosUser, setEditPermisosUser] = useState(null);
  const [editPermisosList, setEditPermisosList] = useState([]);

  const listar = listarEquipoCentro;
  const invitar = invitarUsuarioCentro;
  const actualizar = actualizarUsuarioCentro;

  const cargar = async () => {
    setMiembros(await listar());
  };

  useEffect(() => {
    if (isLoadingAuth || cargandoCentro) return;
    if (!centro?.id) {
      setMiembros([]);
      return;
    }
    cargar();
  }, [isLoadingAuth, cargandoCentro, centro?.id]);

  useEffect(() => {
    if (centro?.modulo) {
      setPermisos(permisosPorCargo(cargo, centro.modulo));
    }
  }, [centro?.modulo]);

  const delModulo = featuresDe(centro?.modulo);
  const cambiarCargoForm = (nuevoCargo) => {
    setCargo(nuevoCargo);
    setPermisos(permisosPorCargo(nuevoCargo, centro?.modulo));
  };
  const togglePermiso = (feat) => {
    setPermisos((prev) => (prev.includes(feat) ? prev.filter((x) => x !== feat) : [...prev, feat]));
  };

  const esResponsable =
    user?.role === "admin" ||
    user?.cargo === "Administrador" ||
    (!!centro?.admin_email && String(centro.admin_email).toLowerCase() === String(user?.email || "").toLowerCase());

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");
    setOcupado(true);
    try {
      const res = await invitar({
        data: {
          email: email.trim(),
          password: clave.trim() || "Medic2026!",
          nombre: nombre.trim() || undefined,
          cargo,
          permisos,
          mpps: mpps.trim() || undefined,
        },
      });
      setEmail("");
      setNombre("");
      setMpps("");
      setClave("Medic2026!");
      setMensaje(`Usuario creado. Acceso: ${res.email} / Clave: ${res.password}`);
      await cargar();
    } catch (err) {
      setError(err?.message || "No se pudo crear el acceso.");
    } finally {
      setOcupado(false);
    }
  };

  const cambiarCargo = async (miembro, nuevo) => {
    setError("");
    try {
      await actualizar({
        data: { userId: miembro.id, cargo: nuevo, permisos: permisosPorCargo(nuevo, centro?.modulo) },
      });
      await cargar();
    } catch (err) {
      setError(err?.message || "No se pudo cambiar el cargo.");
    }
  };

  const enviarClave = (miembro) => {
    setClaveTarget(miembro);
  };

  const eliminarMiembro = async (miembro) => {
    if (!window.confirm(`¿Eliminar al usuario "${miembro.full_name || miembro.email}" del sistema?`)) return;
    setError("");
    try {
      await eliminarUsuarioPorId(miembro.id);
      setMensaje("Usuario eliminado.");
      await cargar();
    } catch (err) {
      setError(err?.message || "No se pudo eliminar el usuario.");
    }
  };

  const abrirEditarPermisos = (m) => {
    const base = Array.isArray(m.permisos) && m.permisos.length > 0
      ? m.permisos
      : permisosPorCargo(m.cargo || "Recepción", centro?.modulo);
    setEditPermisosUser(m);
    setEditPermisosList(base);
  };

  const guardarPermisosMiembro = async () => {
    if (!editPermisosUser) return;
    setError("");
    try {
      await actualizar({
        data: { userId: editPermisosUser.id, permisos: editPermisosList, centroId: centro?.id },
      });
      setEditPermisosUser(null);
      setMensaje(`Permisos actualizados para ${editPermisosUser.full_name || editPermisosUser.email}.`);
      await cargar();
    } catch (err) {
      setError(err?.message || "No se pudieron actualizar los permisos.");
    }
  };

  if (!isLoadingAuth && !cargandoCentro && !centro?.id) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <Users2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Equipo del centro</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Su usuario no está vinculado a un centro. Pida al propietario del CRM que le asigne uno.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Accesos"
        title="Equipo del centro"
        description="Cree los accesos de todo su personal, con su cargo y su código MPPS. Cada persona entra con su propio correo y contraseña."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface p-5 lg:col-span-2">
          <h2 className="mb-3 text-[14px] font-semibold">Usuarios con acceso</h2>
          {miembros.length === 0 ? (
            <p className="rounded-lg bg-secondary/50 px-3 py-3 text-[12px] text-muted-foreground">
              Todavía no hay usuarios además de usted.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {miembros.map((m) => (
                <li key={m.id} className="py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold">{m.full_name || m.email}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{m.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {m.role === "admin" ? (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
                          Propietario CRM
                        </span>
                      ) : esResponsable ? (
                        <Select
                          className="h-8 w-[132px] py-1 text-[11.5px]"
                          value={m.cargo || "Recepción"}
                          onChange={(e) => cambiarCargo(m, e.target.value)}
                        >
                          {CARGOS.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </Select>
                      ) : (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
                          {m.cargo || "Usuario"}
                        </span>
                      )}
                      {m.mpps && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                          {m.mpps}
                        </span>
                      )}
                      {esResponsable && m.role !== "admin" && (
                        <button
                          onClick={() => abrirEditarPermisos(m)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Permisos
                        </button>
                      )}
                      <button
                        onClick={() => enviarClave(m)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                      >
                        <KeyRound className="h-3.5 w-3.5" /> Contraseña
                      </button>
                      {esResponsable && m.role !== "admin" && m.id !== user?.id && (
                        <button
                          onClick={() => eliminarMiembro(m)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    {Array.isArray(m.permisos) && m.permisos.length > 0
                      ? `Permisos: ${m.permisos.map((p) => FEATURES[p] || p).join(", ")}`
                      : m.cargo === "Administrador" || m.role === "admin"
                        ? "Acceso completo al módulo del centro"
                        : "Permisos por defecto del cargo"}
                  </p>
                  {editPermisosUser?.id === m.id && (
                    <div className="mt-2 rounded-lg border border-primary/25 bg-primary/5 p-2.5">
                      <p className="field-label mb-1.5">Editar permisos de {m.full_name || m.email}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {delModulo.map((feat) => {
                          const activo = editPermisosList.includes(feat);
                          return (
                            <button
                              type="button"
                              key={feat}
                              onClick={() =>
                                setEditPermisosList((prev) =>
                                  prev.includes(feat) ? prev.filter((x) => x !== feat) : [...prev, feat]
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                                activo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"
                              }`}
                            >
                              {activo && <Check className="h-3 w-3" />}
                              {FEATURES[feat] || feat}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex justify-end gap-1.5">
                        <Button type="button" variant="outline" onClick={() => setEditPermisosUser(null)} className="h-7 px-2.5 text-[11px]">
                          Cancelar
                        </Button>
                        <Button type="button" onClick={guardarPermisosMiembro} className="h-7 px-2.5 text-[11px]">
                          Guardar permisos
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {esResponsable ? (
          <form onSubmit={enviar} className="surface space-y-3 p-5">
            <div>
              <h2 className="text-[14px] font-semibold">Nuevo usuario</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                {centro ? `${centro.nombre} · ${nombreModulo(centro.modulo)}` : "Centro asignado"}
              </p>
            </div>
            <Field label="Nombre del profesional">
              <TextInput value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Dra. Ana Pérez" />
            </Field>
            <Field label="Correo electrónico">
              <TextInput
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ana@clinica.com"
              />
            </Field>
            <Field label="Contraseña inicial">
              <PasswordInput
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="Medic2026!"
              />
            </Field>
            <Field label="Cargo">
              <Select value={cargo} onChange={(e) => cambiarCargoForm(e.target.value)}>
                {CARGOS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Código MPPS" hint="Solo para médicos.">
              <TextInput value={mpps} onChange={(e) => setMpps(e.target.value)} placeholder="MPPS 108245" />
            </Field>
            <div>
              <p className="field-label mb-1.5">Permisos según su labor</p>
              <div className="flex flex-wrap gap-1.5">
                {delModulo.map((feat) => {
                  const activo = permisos.includes(feat);
                  return (
                    <button
                      type="button"
                      key={feat}
                      onClick={() => togglePermiso(feat)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                        activo ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      {activo && <Check className="h-3 w-3" />}
                      {FEATURES[feat] || feat}
                    </button>
                  );
                })}
              </div>
            </div>
            {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[11.5px] font-medium text-destructive">{error}</p>}
            {mensaje && <p className="rounded-lg bg-primary/10 px-3 py-2 text-[11.5px] font-medium text-primary">{mensaje}</p>}
            <Button type="submit" disabled={ocupado} className="w-full">
              <UserPlus className="h-3.5 w-3.5" /> {ocupado ? "Creando…" : "Crear usuario"}
            </Button>
            <p className="text-[10.5px] leading-snug text-muted-foreground">
              El usuario define su propia contraseña desde el correo de acceso y puede cambiarla cuando quiera.
            </p>
          </form>
        ) : (
          <div className="surface space-y-2 p-5">
            <h2 className="text-[14px] font-semibold">Solo lectura</h2>
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Solo el responsable del centro puede crear o modificar usuarios. Pídale al administrador que le dé acceso
              como responsable.
            </p>
            {error && <p className="text-[11.5px] font-medium text-destructive">{error}</p>}
            {mensaje && <p className="text-[11.5px] font-medium text-primary">{mensaje}</p>}
          </div>
        )}
      </div>
      <CambiarClaveDialog
        open={Boolean(claveTarget)}
        onOpenChange={(v) => { if (!v) setClaveTarget(null); }}
        targetUser={claveTarget}
        isSelf={false}
        onSaved={cargar}
      />
    </div>
  );
}