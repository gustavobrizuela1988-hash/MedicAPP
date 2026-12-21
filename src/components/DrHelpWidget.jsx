import { useState } from "react";
import { Bot, LifeBuoy, Send, Sparkles, X } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const PREGUNTAS_RAPIDAS = [
  "¿Cómo creo una consulta y emito PDF?",
  "¿Cómo controlo vacunas e inventario?",
  "¿Cómo agrego usuarios y permisos?",
  "¿Cómo personalizo los colores y logo?",
];

function responderDrHelp(texto, ruta) {
  const q = texto.toLowerCase();
  if (q.includes("consulta") || q.includes("pdf") || q.includes("orden") || q.includes("diagn")) {
    return "Para registrar una consulta ve a **Consultas → Nueva consulta**. En el campo de diagnóstico puedes hacer clic en la lista desplegable CIE-10 o escribir tu diagnóstico. Al guardar, se genera la orden automática en **Órdenes y farmacia**, donde puedes **Descargar PDF**, **Imprimir** o enviarla por **WhatsApp / Correo + PDF**.";
  }
  if (q.includes("vacuna") || q.includes("inventario") || q.includes("stock") || q.includes("finanza") || q.includes("precio")) {
    return "En **Ingresos y egresos** tienes 3 pestañas:\n1. **Ingresos y egresos**: registra cualquier monto, cantidad y categoría.\n2. **Inventario, vacunas y descartables**: controla lotes, fechas de vencimiento, stock mínimo y usa **Usar / Colocar** para descontar 1 dosis y registrar el ingreso automático.\n3. **Precios y tratamientos editables**: configura tus tarifas y márgenes por especialidad.";
  }
  if (q.includes("usuario") || q.includes("permiso") || q.includes("equipo") || q.includes("clave") || q.includes("contraseña")) {
    return "Ve a **Configuración → Equipo y accesos** para crear usuarios de tu clínica, asignarles cargo (Médico, Recepción, Enfermería, etc.), contraseña inicial y marcar exactamente qué módulos pueden ver. Para cambiar tu propia clave, haz clic en **Cambiar contraseña** al pie del menú izquierdo.";
  }
  if (q.includes("tema") || q.includes("color") || q.includes("logo") || q.includes("nombre") || q.includes("marca")) {
    return "En **Ajustes → Identidad de marca** puedes elegir un **tema en 1 clic**, personalizar el color principal y de acento, subir el logo de tu centro y definir el nombre comercial para tus documentos PDF.";
  }
  if (q.includes("paciente") || q.includes("eliminar") || q.includes("cita") || q.includes("agenda")) {
    return "En **Pacientes** puedes crear fichas clínicas, ver su historial integral o eliminar un paciente junto con todo su historial desde el ícono de papelera. En **Agenda** gestionas las citas y desde **Recordatorios** envías confirmaciones por WhatsApp.";
  }
  if (q.includes("error") || q.includes("falla") || q.includes("soporte") || q.includes("ticket") || q.includes("ayuda")) {
    return "Si detectas alguna falla técnica o necesitas soporte del propietario, haz clic en el botón **Abrir Ticket de Soporte** aquí abajo y tu reporte llegará directo al panel del propietario.";
  }
  const contexto = ruta.includes("finanzas")
    ? "Estás en **Finanzas e Inventario**. Puedes cambiar entre Movimientos, Inventario/Vacunas y Precios Editables."
    : ruta.includes("ordenes")
      ? "Estás en **Órdenes**. Desde aquí puedes descargar el PDF, imprimir o enviar por WhatsApp/Correo."
      : "Soy **Dr Help**, tu asistente de MedicApp.";
  return `${contexto} Pregúntame sobre: consultas, diagnósticos CIE-10, órdenes en PDF, vacunas e inventario, usuarios/permisos o personalización de tu clínica.`;
}

export default function DrHelpWidget() {
  const [abierto, setAbierto] = useState(false);
  const [input, setInput] = useState("");
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mensajes, setMensajes] = useState([
    {
      de: "bot",
      texto: "¡Hola! Soy **Dr Help**, tu asistente inteligente de MedicApp. ¿En qué te puedo ayudar hoy?",
    },
  ]);

  const enviar = (textoManual) => {
    const txt = (textoManual ?? input).trim();
    if (!txt) return;
    const respuesta = responderDrHelp(txt, pathname);
    setMensajes((prev) => [...prev, { de: "user", texto: txt }, { de: "bot", texto: respuesta }]);
    if (!textoManual) setInput("");
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
      {abierto && (
        <div className="flex h-[440px] w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-semibold leading-none">Dr Help · Asistente IA</p>
                <p className="mt-0.5 text-[10.5px] opacity-85">Guía de uso y soporte MedicApp</p>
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
                  "max-w-[88%] whitespace-pre-line rounded-xl px-3 py-2 leading-relaxed",
                  m.de === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-secondary/70 text-foreground"
                )}
              >
                {m.texto.split("**").map((part, idx) =>
                  idx % 2 === 1 ? <strong key={idx}>{part}</strong> : part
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
