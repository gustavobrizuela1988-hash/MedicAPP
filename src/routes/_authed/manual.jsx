import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Building2, CreditCard, Layers, ShieldCheck, Users2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { MODULOS, MODULO_IDS, funcionesDe, precioModulo } from "@/lib/modulos";

export const Route = createFileRoute("/_authed/manual")({ component: Manual });

const PASOS = [
  {
    icon: Building2,
    titulo: "1. Alta del Centro y Usuario Administrador",
    texto:
      "En Clínicas Activas pulsa «Nuevo centro». Registra nombre, RIF, ciudad, especialidades, correo y contraseña inicial del administrador. El módulo elegido (Consultorio $29, Clínica $59 u Hospital $99) incluye 15 días gratis y 2 meses gratis en plan anual.",
  },
  {
    icon: Users2,
    titulo: "2. Equipo, Permisos y Marca Propia",
    texto:
      "Cada clínica configura su logo, tema de fondo, Firma/Sello, MPPS y Colegio de Médicos en «Perfil del Consultorio» y «Ajustes». En «Equipo y accesos» crea usuarios (Médico, Recepción, Enfermería, etc.) con permisos granulares.",
  },
  {
    icon: Layers,
    titulo: "3. Autoagendamiento 24/7 y Agenda",
    texto:
      "En «Agenda» copia el enlace o QR de Autoagendamiento 24/7 (/agendar/<id>). El paciente elige especialidad, médico, fecha y hora, y la cita aparece automáticamente en la agenda del centro.",
  },
  {
    icon: ShieldCheck,
    titulo: "4. Consulta CIE-10, Órdenes PDF con QR y Portal",
    texto:
      "En «Consultas» usa el desplegable CIE-10 adaptado a cualquier especialidad. Al guardar, se genera la orden con QR verificable (/verificar/<id>/<tipo>), descarga en PDF, impresión y envío por WhatsApp o Correo. El paciente también consulta sus récipes en /portal.",
  },
  {
    icon: CreditCard,
    titulo: "5. Finanzas USD/Bs, Vacunas, HCM y Comisiones",
    texto:
      "En «Ingresos y egresos» fija la tasa del día (Bs/USD), registra cobros en dólares o bolívares, controla inventario de vacunas y descartables con lote y vencimiento, precios editables, cartas avales HCM y comisiones médicas.",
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