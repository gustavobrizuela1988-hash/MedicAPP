import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Building2, CreditCard, Layers, ShieldCheck, Users2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { MODULOS, MODULO_IDS, funcionesDe, precioModulo } from "@/lib/modulos";

export const Route = createFileRoute("/_authed/manual")({ component: Manual });

const PASOS = [
  {
    icon: Building2,
    titulo: "1. Cree el centro cliente",
    texto:
      "En Centros y módulos pulse «Nuevo centro». Registre nombre, RIF, ciudad, contacto y el correo del responsable del centro: ese correo es la persona que podrá invitar a su propio equipo.",
  },
  {
    icon: Layers,
    titulo: "2. Asigne el módulo",
    texto:
      "Elija Consultorio Esencial, Clínica Integral u Hospital / Red. El módulo define qué secciones ve el cliente y la mensualidad sugerida; puede cambiarlo cuando quiera y ajustar el monto en el mismo formulario.",
  },
  {
    icon: Users2,
    titulo: "3. Dé acceso a las personas",
    texto:
      "Con «Acceso» asigne usuarios existentes al centro. El responsable del centro invita a todo su personal desde Equipo del centro, sin límite de usuarios. Cada persona entra con su correo y su propia contraseña.",
  },
  {
    icon: ShieldCheck,
    titulo: "4. Controle el estado",
    texto:
      "Prueba para demostraciones, Activo para clientes al día y Suspendido para cortar el acceso sin borrar información. Suspender no elimina pacientes, consultas ni documentos.",
  },
  {
    icon: CreditCard,
    titulo: "5. Siga la producción",
    texto:
      "En Reportes de producción cada centro ve su actividad por día, semana, mes o año. Como propietario, entre a un centro desde el menú de usuario para revisar su información.",
  },
];

function Manual() {
  return (
    <div>
      <PageHeader
        eyebrow="Manual del propietario"
        title="Instrucciones de uso"
        description="Todo lo que necesita para vender, configurar y acompañar a cada centro médico del CRM."
      >
        <Link
          to="/plataforma"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold hover:bg-secondary"
        >
          <BookOpen className="h-3.5 w-3.5" /> Ir a Centros y módulos
        </Link>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {PASOS.map((p) => (
            <section key={p.titulo} className="surface flex gap-3 p-4">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <p.icon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[13.5px] font-semibold">{p.titulo}</h2>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{p.texto}</p>
              </div>
            </section>
          ))}

          <section className="surface p-4">
            <h2 className="text-[13.5px] font-semibold">Buenas prácticas</h2>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-muted-foreground">
              <li>• Mantenga el estado en «Prueba» durante la demostración y pase a «Activo» al cobrar el primer mes.</li>
              <li>• Cada centro ve solo su información: pacientes, consultas, citas, órdenes y documentos quedan aislados.</li>
              <li>• Configure el logo, RIF y datos del centro en Ajustes: se imprimen en todos los documentos.</li>
              <li>• Revise Recordatorios cada mañana para confirmar la asistencia del día siguiente.</li>
              <li>• Un usuario pertenece a un solo centro; si alguien cambia de cliente, reasígnelo desde «Acceso».</li>
            </ul>
          </section>
        </div>

        <div className="space-y-3">
          <section className="surface p-4">
            <h2 className="mb-3 text-[13.5px] font-semibold">Módulos y precios</h2>
            <ul className="space-y-3">
              {MODULO_IDS.map((id) => (
                <li key={id} className="rounded-xl border border-border p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-semibold">{MODULOS[id].nombre}</p>
                    <p className="text-[12.5px] font-bold text-primary">${precioModulo(id)}<span className="text-[10px] font-medium text-muted-foreground">/mes</span></p>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{MODULOS[id].resumen}</p>
                  <p className="mt-1.5 text-[10.5px] text-muted-foreground">{funcionesDe(id).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="surface p-4">
            <h2 className="text-[13.5px] font-semibold">Soporte al cliente</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
              Cuando un centro reporte un problema, revise primero su estado en Centros y módulos y luego la sección
              Ajustes de ese centro. La información clínica nunca se comparte entre centros.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}