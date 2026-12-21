import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  CalendarDays,
  FileText,
  Mail,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { datosDemo } from "@/lib/demo-fns";
import { fmtFecha, money, waLink } from "@/lib/clinica";

export const Route = createFileRoute("/demo/$codigo")({
  ssr: false,
  loader: ({ params }) => datosDemo({ data: { codigo: params.codigo } }),
  head: () => ({
    meta: [
      { title: "Demostración · MedicApp" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const demo = Route.useLoaderData();
  if (!demo) return <Inactivo />;

  const { centro } = demo;
  const tel = String(centro.telefono || "").replace(/[^\d]/g, "");
  const mensaje = `Hola${
    centro.responsable ? ` ${centro.responsable}` : ""
  }, vi la demostración de ${centro.nombre} y quiero conocer el CRM para mi centro.`;
  const wsp = tel ? waLink(tel, mensaje) : `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
  const correo = centro.correo
    ? `mailto:${centro.correo}?subject=${encodeURIComponent("Quiero una demostración del CRM")}`
    : "";
  const iniciales = centro.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-20 border-b border-border bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {centro.logo_url ? (
              <img
                src={centro.logo_url}
                alt={centro.nombre}
                className="h-9 w-9 rounded-lg object-contain"
              />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-[12px] font-bold text-primary-foreground">
                {iniciales}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{centro.nombre}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {centro.tipo}
                {centro.ciudad ? ` · ${centro.ciudad}` : ""}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-gold-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))]">
            Demostración
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-8 sm:py-12">
          <p className="eyebrow">CRM clínico · MedicApp</p>
          <h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-tight sm:text-[34px]">
            Así trabaja {centro.nombre} todos los días
          </h1>
          <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
            Historia clínica electrónica, agenda con recordatorios, presupuestos y documentos en un
            solo lugar. Esta es una vista de demostración con información real del centro en modo
            lectura.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <a
              href={wsp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Solicitar una demostración guiada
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
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {k.label}
              </p>
              <p className="mt-1.5 font-heading text-[26px] font-semibold leading-none">{k.value}</p>
            </div>
          ))}
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="surface p-5 lg:col-span-2">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h2 className="text-[14px] font-semibold">Próximas citas</h2>
            </div>
            {demo.citas.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">
                Sin citas próximas cargadas en este momento.
              </p>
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

        <section className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-primary" />
              <h2 className="text-[14px] font-semibold">Especialidades</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demo.especialidades.length === 0 && (
                <p className="text-[12.5px] text-muted-foreground">Sin especialidades cargadas.</p>
              )}
              {demo.especialidades.map((e) => (
                <span
                  key={e}
                  className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground"
                >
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
            {demo.medicos.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">Sin médicos cargados.</p>
            ) : (
              <ul className="space-y-2">
                {demo.medicos.map((m) => (
                  <li key={m.nombre}>
                    <p className="text-[12.5px] font-semibold">{m.nombre}</p>
                    <p className="text-[11px] text-muted-foreground">{m.especialidad || "—"}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <h2 className="text-[14px] font-semibold">Últimas consultas</h2>
            </div>
            {demo.consultas.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">Sin consultas registradas.</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {demo.consultas.map((c, i) => (
                  <li key={`${c.fecha}-${i}`} className="py-2">
                    <p className="text-[12.5px] font-semibold">{c.paciente}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {fmtFecha(c.fecha)}
                      {c.especialidad ? ` · ${c.especialidad}` : ""}
                    </p>
                    {c.diagnostico && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-foreground/70">
                        {c.diagnostico}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[13px] font-semibold">¿Quiere verlo con sus propios datos?</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Configuramos su centro, especialidades y plantillas en una sesión guiada.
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
          <ShieldCheck className="h-3.5 w-3.5" /> Vista de solo lectura. Los nombres de pacientes
          están abreviados y no se puede editar información.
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