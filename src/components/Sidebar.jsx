import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, Stethoscope, CalendarDays, ClipboardList, Receipt,
  UserCog, SlidersHorizontal, Settings2, LogOut, BellRing, BarChart3, Building2,
  Users2, HeartPulse, Wallet, KeyRound, LifeBuoy, Kanban, MessageSquare,
  Sparkles, CalendarCheck2, CreditCard, MessageCircle, Search, Pin,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import CambiarClaveDialog from "@/components/auth/CambiarClaveDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/AuthContext";
import useCentroActivo from "@/hooks/useCentroActivo";
import useMarca from "@/hooks/useMarca";
import BrandMark from "@/components/BrandMark";
import { nombreModulo } from "@/lib/modulos";
import { cn } from "@/lib/utils";

const GRUPOS = [
  {
    label: "Clínica",
    items: [
      { to: "/", label: "Panel ejecutivo", icon: LayoutDashboard, feature: "panel" },
      { to: "/pacientes", label: "Pacientes", icon: Users, feature: "pacientes" },
      { to: "/consultas", label: "Consultas", icon: Stethoscope, feature: "consultas" },
      { to: "/agenda", label: "Agenda", icon: CalendarDays, feature: "agenda" },
      { to: "/whatsapp", label: "Bandeja WhatsApp", icon: MessageCircle },
      { to: "/recordatorios", label: "Recordatorios", icon: BellRing, feature: "recordatorios" },
      { to: "/seguimiento", label: "Seguimiento y recuperación", icon: HeartPulse },
      { to: "/ordenes", label: "Órdenes y farmacia", icon: ClipboardList, feature: "ordenes" },
      { to: "/tratamientos", label: "Tratamientos", icon: Receipt, feature: "tratamientos" },
      { to: "/finanzas", label: "Ingresos y egresos", icon: Wallet, feature: "finanzas" },
      { to: "/reportes", label: "Reportes", icon: BarChart3, feature: "reportes" },
    ],
  },
  {
    label: "Configuración",
    items: [
      { to: "/medicos", label: "Médicos", icon: UserCog, feature: "medicos" },
      { to: "/especialidades", label: "Especialidades", icon: SlidersHorizontal, feature: "especialidades" },
      { to: "/equipo", label: "Equipo y accesos", icon: Users2, feature: "equipo" },
      { to: "/perfil-consultorio", label: "Perfil del Consultorio", icon: Building2, feature: "ajustes" },
      { to: "/ajustes", label: "Ajustes", icon: Settings2, feature: "ajustes" },
      { to: "/tickets", label: "Soporte y tickets", icon: LifeBuoy },
    ],
  },
];

const GRUPOS_SAAS = [
  {
    label: "Fijados",
    pinned: true,
    items: [
      { to: "/saas-demos", label: "Leads Médicos", icon: Users },
      { to: "/saas-demos", label: "Demos / Calendario", icon: CalendarCheck2, exactHash: "demos" },
      { to: "/saas-pipeline", label: "Pipeline Ventas", icon: Kanban },
    ],
  },
  {
    label: "Módulos SaaS",
    items: [
      { to: "/saas-panel", label: "Panel SaaS", icon: LayoutDashboard },
      { to: "/saas-bandeja", label: "Bandeja Comercial", icon: MessageSquare, badgeKey: "bandeja" },
      { to: "/saas-pipeline", label: "Pipeline Ventas", icon: Kanban },
      { to: "/plataforma", label: "Clínicas Activas", icon: Building2 },
      { to: "/saas-ia", label: "IA & Automatizaciones", icon: Sparkles },
      { to: "/plataforma", label: "Facturación / Planes", icon: CreditCard },
      { to: "/saas-pagos", label: "Cobros y renovaciones", icon: Wallet },
      { to: "/saas-whatsapp", label: "WhatsApp Cloud / QR", icon: MessageCircle },
      { to: "/saas-perfil", label: "Perfil de Empresa SaaS", icon: Building2 },
      { to: "/tickets", label: "Tickets de soporte", icon: LifeBuoy, badgeKey: "tickets" },
    ],
  },
];

export default function Sidebar({ onNavigate }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const { centro, features, esPropietario, enCentro } = useCentroActivo();
  const { marca } = useMarca();
  const [claveOpen, setClaveOpen] = useState(false);
  const [ticketsAbiertos, setTicketsAbiertos] = useState(0);
  const [busquedaMenu, setBusquedaMenu] = useState("");
  const [saasCfg, setSaasCfg] = useState(null);
  const [logoPreviewOpen, setLogoPreviewOpen] = useState(false);

  useEffect(() => {
    const cargarSaas = () =>
      base44.entities.ConfiguracionSaas.list({ limit: 1 })
        .then((p) => setSaasCfg((p?.items || [])[0] || null))
        .catch(() => {});
    cargarSaas();
    window.addEventListener("medicapp:saas-cambio", cargarSaas);
    return () => window.removeEventListener("medicapp:saas-cambio", cargarSaas);
  }, []);

  useEffect(() => {
    if (!esPropietario) return;
    const cargarTickets = () =>
      base44.entities.Ticket.count({ estado: { $ne: "Resuelto" } })
        .then(setTicketsAbiertos)
        .catch(() => {});
    cargarTickets();
    window.addEventListener("medicapp:tickets-cambio", cargarTickets);
    return () => window.removeEventListener("medicapp:tickets-cambio", cargarTickets);
  }, [esPropietario]);

  // El propietario fuera de un centro ve la consola SaaS completa;
  // al entrar a un centro ve únicamente la vista clínica del cliente.
  const esConsolaSaas = esPropietario && !enCentro;
  const qMenu = busquedaMenu.trim().toLowerCase();

  const grupos = (esConsolaSaas ? GRUPOS_SAAS : GRUPOS)
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          (!i.feature || features.includes(i.feature)) &&
          (!qMenu || i.label.toLowerCase().includes(qMenu))
      ),
    }))
    .filter((g) => g.items.length > 0);

  const subtitulo = centro?.nombre || (esPropietario ? "Panel del propietario" : "CRM clínico");

  const logoActivo = esConsolaSaas
    ? saasCfg?.logo_claro || saasCfg?.favicon_url || ""
    : marca?.logo_url || "";
  const tituloActivo = esConsolaSaas
    ? saasCfg?.nombre_comercial || "MedicApp SaaS"
    : centro?.nombre || marca?.nombre_comercial || marca?.nombre_centro || "MedicApp";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3.5 px-5 pb-5 pt-6">
        {logoActivo ? (
          <button
            type="button"
            onClick={() => setLogoPreviewOpen(true)}
            title="Haz clic para ver el logo en grande"
            className="shrink-0 rounded-2xl border border-border bg-white p-1 shadow-sm transition-transform hover:scale-105 hover:ring-2 hover:ring-primary/40"
          >
            <img src={logoActivo} alt={tituloActivo} className="h-16 w-16 rounded-xl object-contain" />
          </button>
        ) : (
          <BrandMark className="h-16 w-16 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="truncate font-heading text-[14px] font-semibold leading-tight text-foreground">
            {tituloActivo}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {esConsolaSaas ? "Panel del propietario" : centro?.tipo || "CRM clínico"}
          </p>
        </div>
      </div>

      <Dialog open={logoPreviewOpen} onOpenChange={setLogoPreviewOpen}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader>
            <DialogTitle>{tituloActivo}</DialogTitle>
          </DialogHeader>
          {logoActivo && (
            <div className="flex justify-center rounded-xl border border-border bg-secondary/30 p-6">
              <img src={logoActivo} alt={tituloActivo} className="max-h-64 max-w-full object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <div className="gold-rule mx-5" />

      {esConsolaSaas && (
        <div className="px-4 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={busquedaMenu}
              onChange={(e) => setBusquedaMenu(e.target.value)}
              placeholder="Buscar módulo o vista…"
              className="h-8 w-full rounded-lg border border-border bg-secondary/40 pl-8 pr-2.5 text-[12px] outline-none focus:border-amber-500"
            />
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {grupos.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="flex items-center gap-1 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
              {group.pinned && <Pin className="h-2.5 w-2.5 text-amber-600" />}
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item, idx) => {
                const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                return (
                  <li key={`${item.to}-${item.label}-${idx}`}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200",
                        active
                          ? esConsolaSaas
                            ? "border-l-2 border-amber-500 bg-amber-500/12 font-semibold text-amber-900 dark:text-amber-200"
                            : "bg-primary text-primary-foreground shadow-[0_10px_24px_-16px_rgba(15,42,45,0.9)]"
                          : "text-foreground/70 hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "h-[16px] w-[16px] transition-colors",
                          active
                            ? esConsolaSaas
                              ? "text-amber-600"
                              : "text-[hsl(var(--gold))]"
                            : "text-muted-foreground group-hover:text-primary"
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badgeKey === "tickets" && ticketsAbiertos > 0 && (
                        <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                          {ticketsAbiertos}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border px-4 py-4">
        <div className="mb-2 flex flex-wrap gap-1">
          {esPropietario ? (
            <span className="inline-flex rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
              Propietario del CRM
            </span>
          ) : user?.cargo ? (
            <span className="inline-flex rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
              {user.cargo}
            </span>
          ) : null}
          {centro && (
            <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-secondary-foreground">
              Módulo {nombreModulo(centro.modulo)}
            </span>
          )}
        </div>
        <p className="truncate text-[13px] font-semibold">{user?.full_name || "Equipo clínico"}</p>
        <p className="truncate text-[11px] text-muted-foreground">{user?.email || "Sesión activa"}</p>
        <button
          onClick={() => setClaveOpen(true)}
          className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <KeyRound className="h-3.5 w-3.5" /> Cambiar contraseña
        </button>
        <button
          onClick={() => logout()}
          className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" /> Cerrar sesión
        </button>
        <CambiarClaveDialog open={claveOpen} onOpenChange={setClaveOpen} targetUser={user} isSelf />
      </div>
    </div>
  );
}
