import { useState } from "react";
import { ArrowRight, Bot, LifeBuoy, Send, Sparkles, X } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const PREGUNTAS_RAPIDAS = [
  "¿Cómo funciona el autoagendamiento 24/7?",
  "¿Cómo uso el Portal del Paciente?",
  "¿Cómo emito PDF y verifico el QR?",
  "¿Cómo registro cobros en USD y Bs?",
  "¿Cómo controlo vacunas e inventario?",
  "¿Cómo llevo Seguros HCM y Comisiones?",
  "¿Cómo edito permisos de usuarios?",
  "¿Cómo personalizo logo, firma y tema?",
];

function responderDrHelp(texto, ruta) {
  const q = texto.toLowerCase();
  if (q.includes("autoagendamiento") || q.includes("24/7") || q.includes("cita") || q.includes("agenda")) {
    return {
      texto:
        "En **Agenda de citas**, arriba verás el recuadro de **Autoagendamiento 24/7** con tu enlace único y un botón **Ver QR**. Cuando un paciente entra o escanea el QR, selecciona especialidad, médico, fecha y hora, y la cita aparece automáticamente en tu agenda.",
      link: { to: "/agenda", label: "Ir a Agenda 24/7" },
    };
  }
  if (q.includes("portal")) {
    return {
      texto:
        "En el **Portal del Paciente** (`/portal`), el paciente ingresa su cédula (ej. `V-18456321`) y puede ver sus próximas citas, su historial de consultas y descargar sus récipes y órdenes en PDF sin saturar a recepción.",
      link: { to: "/pacientes", label: "Ir a Pacientes / Portal" },
    };
  }
  if (q.includes("qr") || q.includes("pdf") || q.includes("consulta") || q.includes("orden") || q.includes("diagn")) {
    return {
      texto:
        "1. En **Consultas → Nueva consulta** usa la lista desplegable **CIE-10** (adaptada a todas las especialidades).\n2. Al guardar, se crea la orden automática en **Órdenes y farmacia** con **Descargar PDF**, **Imprimir** y **WhatsApp / Correo + PDF**.\n3. Cada documento lleva un **código QR local** que al escanearse abre `/verificar/...` con el documento verificado al instante.",
      link: { to: "/ordenes", label: "Ir a Órdenes y PDF" },
    };
  }
  if (q.includes("usd") || q.includes("bs") || q.includes("tasa") || q.includes("bcv") || q.includes("cobro")) {
    return {
      texto:
        "En **Ingresos y egresos**, arriba fija la **Tasa del día (Bs/USD)**. Al pulsar **Nuevo movimiento**, elige si cobras en **USD** o **Bs**: el sistema convierte automáticamente y guarda la tasa exacta usada en ese pago.",
      link: { to: "/finanzas", label: "Ir a Finanzas USD/Bs" },
    };
  }
  if (q.includes("vacuna") || q.includes("inventario") || q.includes("stock") || q.includes("descartable") || q.includes("pediatr")) {
    return {
      texto:
        "En **Ingresos y egresos → Inventario, vacunas y descartables** registras cada vacuna o insumo con **lote, fecha de vencimiento, stock mínimo, costo y precio**. Con el botón **Usar / Colocar** descuentas 1 dosis y registras automáticamente el ingreso.",
      link: { to: "/finanzas", label: "Ir a Inventario y Vacunas" },
    };
  }
  if (q.includes("hcm") || q.includes("seguro") || q.includes("aval") || q.includes("comision")) {
    return {
      texto:
        "En **Ingresos y egresos → Seguros HCM y Comisiones** registras cartas avales (aseguradora, N° aval, copago y estado) y ves el cálculo automático de **comisiones médicas en USD y Bs** según los ingresos de cada especialista.",
      link: { to: "/finanzas", label: "Ir a Seguros HCM" },
    };
  }
  if (q.includes("usuario") || q.includes("permiso") || q.includes("equipo") || q.includes("clave") || q.includes("contraseña")) {
    return {
      texto:
        "En **Configuración → Equipo y accesos** (o desde el panel del Propietario en **Acceso**) puedes crear usuarios con su contraseña inicial y **editar los permisos** de cualquier miembro en cualquier momento pulsando el botón **Permisos**.",
      link: { to: "/equipo", label: "Ir a Equipo y Permisos" },
    };
  }
  if (q.includes("tema") || q.includes("color") || q.includes("logo") || q.includes("firma") || q.includes("sello") || q.includes("mpps")) {
    return {
      texto:
        "En **Perfil del Consultorio** cargas tu logo, firma digital, sello húmedo, RIF, MPPS y Colegio de Médicos para tus PDFs. En **Ajustes → Identidad de marca** eliges tu tema de color y tema de fondo.",
      link: { to: "/perfil-consultorio", label: "Ir a Perfil del Consultorio" },
    };
  }
  if (q.includes("whatsapp") || q.includes("bandeja") || q.includes("chat")) {
    return {
      texto:
        "Desde **Bandeja WhatsApp** atiendes a pacientes y representantes con notas internas entre secretaría y doctor, adjuntas PDFs y usas plantillas rápidas. Si conectas Meta WhatsApp Cloud API, los mensajes salen directo desde el servidor.",
      link: { to: "/whatsapp", label: "Ir a Bandeja WhatsApp" },
    };
  }
  if (q.includes("error") || q.includes("falla") || q.includes("soporte") || q.includes("ticket")) {
    return {
      texto: "Si detectas alguna falla técnica, abre un **Ticket de Soporte** y llegará directo al panel del propietario.",
      link: { to: "/tickets", label: "Abrir Ticket de Soporte" },
    };
  }
  const contexto = ruta.includes("finanzas")
    ? "Estás en **Finanzas e Inventario**: puedes manejar USD/Bs, vacunas, precios editables y Seguros HCM."
    : ruta.includes("agenda")
      ? "Estás en **Agenda**: arriba tienes tu enlace y QR de Autoagendamiento 24/7."
      : "Soy **Dr Help**, tu asistente inteligente de MedicApp.";
  return {
    texto: `${contexto} Toca cualquiera de las preguntas rápidas o pregúntame sobre citas 24/7, QR/PDF, USD/Bs, vacunas, HCM, permisos o WhatsApp.`,
    link: null,
  };
}

export default function DrHelpWidget() {
  const [abierto, setAbierto] = useState(false);
  const [input, setInput] = useState("");
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mensajes, setMensajes] = useState([
    {
      de: "bot",
      texto: "¡Hola! Soy **Dr Help**, tu asistente de MedicApp. ¿En qué te ayudo hoy?",
      link: null,
    },
  ]);

  const enviar = (textoManual) => {
    const txt = (textoManual ?? input).trim();
    if (!txt) return;
    const resp = responderDrHelp(txt, pathname);
    setMensajes((prev) => [...prev, { de: "user", texto: txt }, { de: "bot", texto: resp.texto, link: resp.link }]);
    if (!textoManual) setInput("");
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
      {abierto && (
        <div className="flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-semibold leading-none">Dr Help · Asistente IA</p>
                <p className="mt-0.5 text-[10.5px] opacity-85">Guía interactiva y soporte MedicApp</p>
              </div>
            </div>
            <button
              onClick={() => setAbierto(false)}
              className="rounded-lg p-1 hover:bg-white/15"
              aria-label="Cerrar Dr Help"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-[12px]">
            {mensajes.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[90%] whitespace-pre-line rounded-xl px-3 py-2 leading-relaxed",
                  m.de === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-secondary/70 text-foreground"
                )}
              >
                <div>
                  {m.texto.split("**").map((part, idx) =>
                    idx % 2 === 1 ? <strong key={idx}>{part}</strong> : part
                  )}
                </div>
                {m.link && (
                  <Link
                    to={m.link.to}
                    onClick={() => setAbierto(false)}
                    className="mt-2 inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                  >
                    {m.link.label} <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-1 pt-1">
              {PREGUNTAS_RAPIDAS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => enviar(q)}
                  className="rounded-full border border-border bg-background px-2.5 py-1 text-[10.5px] font-medium text-primary hover:bg-secondary"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border bg-background/60 px-3 py-2">
            <Link
              to="/tickets"
              onClick={() => setAbierto(false)}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 py-1.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/20"
            >
              <LifeBuoy className="h-3.5 w-3.5" /> Reportar falla / Abrir Ticket de Soporte
            </Link>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviar();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribe tu duda aquí…"
                className="h-9 flex-1 rounded-lg border border-border bg-card px-3 text-[12px] outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground hover:opacity-90"
                aria-label="Enviar"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-[12.5px] font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-105"
      >
        <Sparkles className="h-4 w-4 text-[hsl(var(--gold))]" />
        Dr Help
      </button>
    </div>
  );
}
