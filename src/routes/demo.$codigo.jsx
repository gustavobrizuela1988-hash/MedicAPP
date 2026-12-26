import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity, CalendarDays, CheckCircle2, DollarSign, FileText, Mail,
  MessageCircle, Package, QrCode, ShieldCheck, Sparkles, Stethoscope, Users,
} from "lucide-react";
import { datosDemo } from "@/lib/demo-fns";
import { QrLocal } from "@/components/ui/qr-local";
import { fmtFecha, money, waLink } from "@/lib/clinica";
import { MODULOS, MODULO_IDS } from "@/lib/modulos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/demo/$codigo")({
  ssr: false,
  loader: ({ params }) => datosDemo({ data: { codigo: params.codigo } }),
  head: () => ({
    meta: [
      { title: "Demostración Interactiva · MedicApp" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DemoPage,
});

const DEMO_VACUNAS = [
  { nombre: "Vacuna Pentavalente", lote: "PV-2026A", vence: "2027-06-30", stock: 18, costo: 14, venta: 28 },
  { nombre: "Vacuna Neumococo 13V", lote: "NM-2026C", vence: "2027-03-15", stock: 9, costo: 22, venta: 42 },
  { nombre: "Jeringa descartable 3ml (×100)", lote: "JD-881", vence: "2028-01-10", stock: 4, costo: 8, venta: 15 },
];

function DemoPage() {
  const demo = Route.useLoaderData();
  const [tab, setTab] = useState("resumen");
  if (!demo) return <Inactivo />;

  const { centro } = demo;
  const tel = String(centro.telefono || "").replace(/[^\d]/g, "");
  const mensaje = `Hola${
    centro.responsable ? ` ${centro.responsable}` : ""
  }, vi la demostración interactiva de ${centro.nombre} en MedicApp y quiero activar mi prueba gratis de 15 días.`;
  const wsp = tel ? waLink(tel, mensaje) : `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
  const correo = centro.correo
    ? `mailto:${centro.correo}?subject=${encodeURIComponent("Quiero una demostración de MedicApp")}`
    : "";
  const iniciales = centro.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const origin = typeof window !== "undefined" ? window.location.origin : "https://medicapp-352v.vercel.app";
  const agendarUrl = centro.id ? `${origin}/agendar/${centro.id}` : `${origin}/agendar`;
  const recipeDemoUrl = `${origin}/verificar/demo-recipe/recipe`;
  const portalUrl = `${origin}/portal`;
  const tasa = Number(centro.tasa_bcv || 52);

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {centro.logo_url ? (
              <img src={centro.logo_url} alt={centro.nombre} className="h-10 w-10 rounded-lg object-contain" />
            ) : (
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-[12px] font-bold text-primary-foreground">
                {iniciales}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold">{centro.nombre}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {centro.tipo}{centro.ciudad ? ` · ${centro.ciudad}` : ""} · Demostración interactiva
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-gold-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))] sm:inline-flex">
              Demo en vivo
            </span>
            <a
              href={wsp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Activar 15 días gratis
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-8 sm:py-10">
          <p className="eyebrow">CRM clínico todo-en-uno · MedicApp</p>
          <h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-tight sm:text-[34px]">
            Así opera {centro.nombre} con MedicApp todos los días
          </h1>
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
            Explora cada módulo en tiempo real: agenda 24/7 con QR, historia clínica CIE-10, récipes verificables, finanzas bimoneda USD/Bs, inventario de vacunas y comisiones médicas.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <a
              href={wsp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Solicitar demostración guiada
            </a>
            <a
              href={agendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/8 px-4 py-2.5 text-[12.5px] font-semibold text-primary hover:bg-primary/15"
            >
              <QrCode className="h-3.5 w-3.5" /> Probar Citas 24/7
            </a>
            {correo && (
              <a
                href={correo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-[12.5px] font-semibold hover:bg-secondary"
              >
                <Mail className="h-3.5 w-3.5" /> Escribir por correo
              </a>
            )}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {demo.kpis.map((k) => (
            <div key={k.label} className="surface p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{k.label}</p>
              <p className="mt-1.5 font-heading text-[26px] font-semibold leading-none">{k.value}</p>
            </div>
          ))}
        </section>

        {/* Navegación por módulos dentro de la Demo */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-border pb-3">
          {[
            { id: "resumen", label: "Panel, Agenda y Consultas", icon: CalendarDays },
            { id: "citas24", label: "Citas 24/7, QR y Portal", icon: QrCode },
            { id: "documentos", label: "Récipe PDF y CIE-10", icon: FileText },
            { id: "finanzas", label: "Finanzas USD/Bs y Vacunas", icon: DollarSign },
            { id: "planes", label: "Planes y Precios", icon: Sparkles },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold transition-all",
                tab === t.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "resumen" && (
          <div className="mt-4 space-y-4">
            <section className="grid gap-4 lg:grid-cols-3">
              <div className="surface p-5 lg:col-span-2">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <h2 className="text-[14px] font-semibold">Próximas citas en agenda</h2>
                </div>
                {demo.citas.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">Sin citas próximas cargadas en este momento.</p>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {demo.citas.map((c, i) => (
                      <li key={`${c.fecha}-${c.hora}-${i}`} className="flex items-center gap-3 py-2.5">
                        <div className="w-14 shrink-0">
                          <p className="text-[12.5px] font-semibold">{c.hora || "—"}</p>
                          <p className="text-[10.5px] text-muted-foreground">{fmtFecha(c.fecha)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold">{c.paciente}</p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {[c.especialidad, c.medico].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-semibold text-foreground/70">
                          {c.estado || "Programada"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="surface p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <h2 className="text-[14px] font-semibold">Presupuestos por etapa</h2>
                </div>
                {demo.pipeline.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">Sin presupuestos cargados.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {demo.pipeline.map((p) => (
                      <li key={p.etapa}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[12px] font-medium">{p.etapa}</span>
                          <span className="text-[11.5px] text-muted-foreground">{p.total}</span>
                        </div>
                        <p className="text-[11px] text-primary">{`$${money(p.monto)}`}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-3">
              <div className="surface p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  <h2 className="text-[14px] font-semibold">Especialidades activas</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {demo.especialidades.map((e) => (
                    <span key={e} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground">
                      {e}
                    </span>
                  ))}
                </div>
              </div>

              <div className="surface p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <h2 className="text-[14px] font-semibold">Equipo médico</h2>
                </div>
                <ul className="space-y-2">
                  {demo.medicos.map((m) => (
                    <li key={m.nombre}>
                      <p className="text-[12.5px] font-semibold">{m.nombre}</p>
                      <p className="text-[11px] text-muted-foreground">{m.especialidad || "—"}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="surface p-5">
                <div className="mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <h2 className="text-[14px] font-semibold">Últimas consultas CIE-10</h2>
                </div>
                <ul className="divide-y divide-border/70">
                  {demo.consultas.map((c, i) => (
                    <li key={`${c.fecha}-${i}`} className="py-2">
                      <p className="text-[12.5px] font-semibold">{c.paciente}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {fmtFecha(c.fecha)}{c.especialidad ? ` · ${c.especialidad}` : ""}
                      </p>
                      {c.diagnostico && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-foreground/70">{c.diagnostico}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}

        {tab === "citas24" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="surface p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Autoagendamiento 24/7 con QR</h2>
              <p className="text-[12.5px] text-muted-foreground">
                El paciente escanea este QR o entra al enlace, elige especialidad, médico y únicamente los días y horas en que ese doctor atiende. La cita cae directo en la agenda del consultorio.
              </p>
              <div className="flex items-center gap-4 rounded-xl bg-secondary/40 p-4">
                <div className="rounded-xl border border-border bg-white p-2">
                  <QrLocal value={agendarUrl} size={110} />
                </div>
                <div className="space-y-2">
                  <p className="text-[11.5px] font-mono text-primary break-all">{agendarUrl}</p>
                  <a href={agendarUrl} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground">
                    Probar formulario 24/7
                  </a>
                </div>
              </div>
            </div>

            <div className="surface p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Portal del Paciente y WhatsApp</h2>
              <p className="text-[12.5px] text-muted-foreground">
                Cada paciente consulta sus citas y descarga sus récipes/órdenes en PDF con su cédula sin saturar a recepción, además de recibir recordatorios por WhatsApp.
              </p>
              <ul className="space-y-2 text-[12px]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Solo lectura: el paciente nunca modifica la historia clínica.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Bandeja WhatsApp integrada para secretaría y médicos.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Enlace directo: <span className="font-mono text-primary">{portalUrl}</span></li>
              </ul>
              <a href={portalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-semibold hover:bg-secondary">
                Abrir Portal del Paciente
              </a>
            </div>
          </div>
        )}

        {tab === "documentos" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="surface p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Ejemplo de Récipe Digital Verificable</h2>
              <div className="rounded-xl border border-border bg-white p-5 text-[#12303a] shadow-sm">
                <div className="flex items-start justify-between border-b border-border pb-3">
                  <div>
                    <p className="text-[14px] font-bold text-primary">{centro.nombre}</p>
                    <p className="text-[10.5px] text-muted-foreground">MPPS · Colegio de Médicos · Logo y Marca de Agua</p>
                  </div>
                  <QrLocal value={recipeDemoUrl} size={84} />
                </div>
                <div className="mt-3 space-y-2 text-[12px]">
                  <p><strong>Paciente:</strong> Camila D. (Pediatría) · <strong>CIE-10:</strong> J00 Rinofaringitis aguda</p>
                  <p className="rounded bg-secondary/50 p-2"><strong>Rp.</strong> Acetaminofén jarabe pediátrico — 5 ml cada 6 horas si hay fiebre + Hidratación oral.</p>
                  <p className="text-[10.5px] text-muted-foreground">✓ Firma digitalizada + Sello húmedo + QR privado verificable en cualquier teléfono.</p>
                  <a
                    href={recipeDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground"
                  >
                    Ver Récipe PDF completo
                  </a>
                </div>
              </div>
            </div>

            <div className="surface p-5 space-y-2.5">
              <h2 className="text-[15px] font-semibold">¿Qué incluye el módulo clínico?</h2>
              <ul className="space-y-2 text-[12.5px] text-muted-foreground">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Lista desplegable de diagnósticos CIE-10 para todas las especialidades.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Alerta visible de alergias críticas en la ficha y en el PDF.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Órdenes de laboratorio, RX, reposos e informes listos para imprimir o enviar por WhatsApp/Correo + PDF.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Roles y permisos granulares (Médico, Secretaría, Enfermería, Laboratorio).</li>
              </ul>
            </div>
          </div>
        )}

        {tab === "finanzas" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="surface p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <DollarSign className="h-4 w-4 text-primary" /> Cobros USD / Bs y Comisiones (Tasa Bs {money(tasa)})
              </h2>
              <div className="space-y-2 text-[12.5px]">
                <div className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2">
                  <span>Consulta Pediátrica (Pago Móvil / Zelle)</span>
                  <span className="font-semibold text-emerald-700">$40.00 · Bs {money(40 * tasa)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2">
                  <span>Comisión médica calculada (50%)</span>
                  <span className="font-semibold text-primary">$20.00 · Bs {money(20 * tasa)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2">
                  <span>Carta Aval Seguro HCM (Mercantil / Caracas)</span>
                  <span className="font-semibold text-amber-700">Aprobada · $180.00</span>
                </div>
              </div>
            </div>

            <div className="surface p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <Package className="h-4 w-4 text-primary" /> Inventario de Vacunas y Descartables
              </h2>
              <div className="space-y-2 text-[12px]">
                {DEMO_VACUNAS.map((v) => (
                  <div key={v.lote} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <div>
                      <p className="font-semibold">{v.nombre}</p>
                      <p className="text-[11px] text-muted-foreground">Lote {v.lote} · Vence {v.vence}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-primary">Stock: {v.stock}</p>
                      <p className="text-[10.5px] text-muted-foreground">Costo ${v.costo} / Venta ${v.venta}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "planes" && (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {MODULO_IDS.map((id) => {
              const m = MODULOS[id];
              return (
                <div key={id} className="surface flex flex-col justify-between p-5">
                  <div>
                    <p className="font-heading text-[16px] font-semibold">{m.nombre}</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">{m.resumen}</p>
                    <p className="mt-3 font-heading text-2xl font-bold text-primary">
                      ${m.precio}<span className="text-[12px] font-normal text-muted-foreground">/mes por centro</span>
                    </p>
                    <p className="mt-1 inline-block rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ${m.precio_anual}/año (2 meses gratis)
                    </p>
                    <ul className="mt-3 space-y-1 text-[11.5px] text-muted-foreground">
                      <li>· Prueba inicial: 15 días gratis</li>
                      <li>· Hasta {m.limites.usuarios} usuarios incluidos</li>
                      <li>· {m.limites.whatsapp_mes} mensajes WhatsApp/mes</li>
                      <li>· {m.limites.ia_mes} consultas asistente IA/mes</li>
                    </ul>
                  </div>
                  <a
                    href={wsp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center justify-center rounded-lg bg-primary px-3 py-2 text-[12px] font-semibold text-primary-foreground"
                  >
                    Empezar 15 días gratis
                  </a>
                </div>
              );
            })}
          </div>
        )}

        <section className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[13.5px] font-semibold">¿Quiere probar MedicApp con los datos reales de su consultorio?</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Activamos su centro, logo, especialidades y enlaces de citas 24/7 en minutos (15 días gratis).
            </p>
          </div>
          <a
            href={wsp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-semibold text-primary-foreground"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Hablar con el equipo
          </a>
        </section>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" /> Vista de demostración interactiva. Los nombres de pacientes están abreviados para proteger su privacidad.
        </p>
      </main>
    </div>
  );
}

function Inactivo() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="surface max-w-md p-8 text-center">
        <CalendarDays className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Este enlace de demostración no está activo</h1>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
          Pida al centro un enlace actualizado o conozca MedicApp desde la página principal.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground"
        >
          Ir a MedicApp
        </Link>
      </div>
    </div>
  );
}
