import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, Building2, Eraser, KeyRound, LogIn, Pencil, Plus, Power, Share2, Trash2, Users2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarCentroCompleto } from "@/lib/eliminacion";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import CentroForm from "@/components/plataforma/CentroForm";
import AccesoCentroDialog from "@/components/plataforma/AccesoCentroDialog";
import LimpiarCentroDialog from "@/components/plataforma/LimpiarCentroDialog";
import DemoLinkDialog from "@/components/plataforma/DemoLinkDialog";
import PlanForm from "@/components/plataforma/PlanForm";
import CambiarClaveDialog from "@/components/auth/CambiarClaveDialog";
import { entrarAlCentro } from "@/lib/centroActual";
import { conReintento, invalidarCatalogo } from "@/lib/catalogo";
import { cargarPlanes, precioDe } from "@/lib/planes";
import { MODULOS, MODULO_IDS, funcionesDe, nombreModulo } from "@/lib/modulos";
import { resumenEspecialidades } from "@/lib/especialidades";
import { fmtFecha, money } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/plataforma")({ component: Plataforma });

const ESTADO_CLS = {
  Activo: "bg-emerald-500/12 text-emerald-700",
  Prueba: "bg-amber-500/15 text-amber-700",
  Suspendido: "bg-destructive/10 text-destructive",
};

const MODULO_CLS = {
  consultorio: "bg-sky-500/12 text-sky-700",
  clinica: "bg-emerald-500/12 text-emerald-700",
  hospital: "bg-violet-500/12 text-violet-700",
};

function Plataforma() {
  const { user } = Route.useRouteContext();
  const [centros, setCentros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [acceso, setAcceso] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [limpiar, setLimpiar] = useState(null);
  const [demo, setDemo] = useState(null);
  const [planEdit, setPlanEdit] = useState(null);
  const [claveOpen, setClaveOpen] = useState(false);
  const [planes, setPlanes] = useState(() =>
    MODULO_IDS.map((id) => ({
      codigo: id,
      nombre: MODULOS[id].nombre,
      resumen: MODULOS[id].resumen,
      precio: MODULOS[id].precio,
    }))
  );
  const navigate = useNavigate();

  const entrar = (centro) => {
    entrarAlCentro(centro);
    invalidarCatalogo();
    navigate({ to: "/" });
  };

  const cargar = () => {
    conReintento(() => base44.entities.Centro.list("-created_date", 200))
      .then((page) => setCentros(page?.items || page || []))
      .catch(() => setCentros([]))
      .finally(() => setCargando(false));
    conReintento(() => base44.entities.User.list())
      .then((lista) => setUsuarios(lista?.items || lista || []))
      .catch(() => setUsuarios([]));
    cargarPlanes()
      .then(setPlanes)
      .catch(() => {});
  };

  useEffect(() => {
    if (user?.role === "admin") cargar();
    else setCargando(false);
  }, [user]);

  if (user?.role !== "admin") {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <Building2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Panel del propietario</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Este panel administra los centros clientes del CRM. Solo la cuenta propietaria puede entrar aquí.
        </p>
      </div>
    );
  }

  const porModulo = (id) => centros.filter((c) => c.modulo === id).length;
  const activos = centros.filter((c) => c.estado === "Activo").length;
  const prueba = centros.filter((c) => c.estado === "Prueba").length;
  const suspendidos = centros.filter((c) => c.estado === "Suspendido").length;
  const ingresoMensual = centros
    .filter((c) => c.estado !== "Suspendido")
    .reduce((total, c) => total + (Number(c.mensualidad) || precioDe(planes, c.modulo)), 0);

  const cambiarEstado = async (centro) => {
    const siguiente = centro.estado === "Suspendido" ? "Activo" : "Suspendido";
    await base44.entities.Centro.update(centro.id, { estado: siguiente });
    cargar();
  };

  const eliminarCentro = async (centro) => {
    if (!window.confirm(`¿Eliminar el centro "${centro.nombre}" junto con todos sus usuarios y registros? Esta acción no se puede deshacer.`)) return;
    await eliminarCentroCompleto(centro);
    toast.success(`Centro "${centro.nombre}" eliminado.`);
    cargar();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Base de clientes · MedicApp"
        title="Clientes y módulos"
        description="Registre cada centro cliente, cree sus usuarios, ajuste el precio de cada módulo y entre a su CRM cuando lo necesite."
      >
        <Button variant="outline" onClick={() => setClaveOpen(true)}>
          <KeyRound className="h-3.5 w-3.5" /> Mi contraseña
        </Button>
        <Link
          to="/manual"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold hover:bg-secondary"
        >
          <BookOpen className="h-3.5 w-3.5" /> Instrucciones de uso
        </Link>
        <Button onClick={() => { setEditando(null); setFormOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nuevo centro
        </Button>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total clientes", valor: centros.length, hint: "Cartera completa" },
          { label: "Centros activos", valor: activos, hint: "Con acceso al CRM" },
          { label: "En prueba", valor: prueba, hint: "Periodo de demostración" },
          { label: "Suspendidos", valor: suspendidos, hint: "Sin acceso" },
          { label: "Ingreso mensual", valor: `$${money(ingresoMensual)}`, hint: "Mensualidades vigentes" },
        ].map((k) => (
          <div key={k.label} className="surface p-4">
            <p className="field-label">{k.label}</p>
            <p className="mt-1 font-heading text-2xl font-semibold">{k.valor}</p>
            <p className="text-[11px] text-muted-foreground">{k.hint}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        {planes.map((m) => (
          <div key={m.codigo} className="surface p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-heading text-[13.5px] font-semibold">{m.nombre}</p>
              <div className="flex shrink-0 items-center gap-1">
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", MODULO_CLS[m.codigo])}>
                  {porModulo(m.codigo)}
                </span>
                <button
                  onClick={() => setPlanEdit(m)}
                  title="Editar módulo"
                  className="rounded-md p-1 text-primary transition-colors hover:bg-primary/10"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{m.resumen}</p>
            <p className="mt-2 font-heading text-[15px] font-semibold text-primary">
              ${money(m.precio)}<span className="text-[10.5px] font-medium text-muted-foreground"> /mes por centro</span>
              <span className="ml-2 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                ${money(MODULOS[m.codigo]?.precio_anual || m.precio * 10)}/año (2 meses gratis)
              </span>
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
              Prueba inicial: 15 días gratis · {MODULOS[m.codigo]?.limites?.usuarios} usuarios · {MODULOS[m.codigo]?.limites?.whatsapp_mes} WhatsApp/mes · {MODULOS[m.codigo]?.limites?.ia_mes} IA/mes
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
              {MODULOS[m.codigo].features.length} funciones: {funcionesDe(m.codigo).join(" · ")}
            </p>
          </div>
        ))}
      </div>

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Centro</th>
                <th className="px-4 py-3 font-semibold">Módulo</th>
                <th className="px-4 py-3 font-semibold">Usuarios</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Contacto</th>
                <th className="px-4 py-3 font-semibold">Alta</th>
                <th className="px-4 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">Cargando centros…</td></tr>
              )}
              {!cargando && centros.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">
                  Todavía no hay centros. Cree el primero con “Nuevo centro”.
                </td></tr>
              )}
              {centros.map((c) => (
                <tr key={c.id} className="border-b border-border/70 last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-[12.5px] font-semibold">{c.nombre}</p>
                    <p className="text-[11px] text-muted-foreground">{c.tipo}{c.ciudad ? ` · ${c.ciudad}` : ""}</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-primary">{resumenEspecialidades(c)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", MODULO_CLS[c.modulo])}>
                      {nombreModulo(c.modulo)}
                    </span>
                    <p className="mt-1 text-[11px] font-semibold text-primary">
                      ${money(c.mensualidad || precioDe(planes, c.modulo))}/mes
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[12px] font-semibold">
                    {usuarios.filter((u) => u.centro_id === c.id).length}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", ESTADO_CLS[c.estado] || ESTADO_CLS.Prueba)}>
                      {c.estado || "Prueba"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-[12px]">{c.contacto_nombre || "—"}</p>
                    <p className="text-[11px] text-muted-foreground">{c.telefono || c.correo || "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{c.fecha_alta ? fmtFecha(c.fecha_alta) : "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => entrar(c)}
                        className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                      >
                        <LogIn className="h-3.5 w-3.5" /> Entrar al centro
                      </button>
                      <button
                        onClick={() => setDemo(c)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                      >
                        <Share2 className="h-3.5 w-3.5" /> Demo
                      </button>
                      <button
                        onClick={() => { setEditando(c); setFormOpen(true); }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        onClick={() => setLimpiar(c)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-secondary"
                      >
                        <Eraser className="h-3.5 w-3.5" /> Limpiar
                      </button>
                      <button
                        onClick={() => setAcceso(c)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                      >
                        <Users2 className="h-3.5 w-3.5" /> Acceso
                      </button>
                      <button
                        onClick={() => cambiarEstado(c)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold hover:bg-secondary",
                          c.estado === "Suspendido" ? "text-emerald-700" : "text-amber-700"
                        )}
                      >
                        <Power className="h-3.5 w-3.5" /> {c.estado === "Suspendido" ? "Activar" : "Suspender"}
                      </button>
                      <button
                        onClick={() => eliminarCentro(c)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CentroForm
        open={formOpen}
        onOpenChange={setFormOpen}
        centro={editando}
        onSaved={() => { cargar(); }}
      />
      <AccesoCentroDialog open={!!acceso} onOpenChange={(v) => !v && setAcceso(null)} centro={acceso} />
      {demo && (
        <DemoLinkDialog
          centro={demo}
          onOpenChange={(v) => !v && setDemo(null)}
          onSaved={() => cargar()}
        />
      )}
      {planEdit && (
        <PlanForm
          plan={planEdit}
          onOpenChange={(v) => !v && setPlanEdit(null)}
          onSaved={() => cargarPlanes().then(setPlanes)}
        />
      )}
      <LimpiarCentroDialog
        open={!!limpiar}
        onOpenChange={(v) => !v && setLimpiar(null)}
        centro={limpiar}
        onDone={cargar}
      />
      <CambiarClaveDialog open={claveOpen} onOpenChange={setClaveOpen} targetUser={user} isSelf />
    </div>
  );
}