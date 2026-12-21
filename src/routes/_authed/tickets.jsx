import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, LifeBuoy, Mail, MessageSquarePlus, Send } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import useCentroActivo from "@/hooks/useCentroActivo";
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextArea, TextInput } from "@/components/forms/FormField";
import { fmtFecha } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/tickets")({ component: Tickets });

const ESTADO_STYLE = {
  Abierto: "bg-amber-500/15 text-amber-700",
  "En revisión": "bg-sky-500/15 text-sky-700",
  Resuelto: "bg-emerald-500/15 text-emerald-700",
};

const MODULOS_TICKET = [
  "General",
  "Pacientes / Historial",
  "Consultas / Diagnósticos",
  "Agenda / Recordatorios",
  "Órdenes / PDF",
  "Ingresos, egresos e inventario",
  "Equipo y permisos",
  "Acceso / Contraseña",
];

function Tickets() {
  const { user } = useAuth();
  const { centro, esPropietario, enCentro } = useCentroActivo();
  const vistaPropietario = esPropietario && !enCentro;

  const [tickets, setTickets] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [asunto, setAsunto] = useState("");
  const [modulo, setModulo] = useState("General");
  const [prioridad, setPrioridad] = useState("Media");
  const [descripcion, setDescripcion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [respuestas, setRespuestas] = useState({});

  const cargar = async () => {
    setCargando(true);
    const page = vistaPropietario
      ? await base44.entities.Ticket.list("-created_date", 200)
      : await base44.entities.Ticket.filter(
          centro?.id ? { centro_id: centro.id } : { usuario_email: user?.email || "" },
          { sort: "-created_date", limit: 100 }
        );
    setTickets(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, [vistaPropietario, centro?.id]);

  const crearTicket = async (e) => {
    e.preventDefault();
    if (!asunto.trim() || !descripcion.trim()) {
      toast.error("Escriba el asunto y el detalle del problema.");
      return;
    }
    setEnviando(true);
    try {
      await base44.entities.Ticket.create({
        centro_id: centro?.id || "",
        centro_nombre: centro?.nombre || "Centro clínico",
        usuario_nombre: user?.full_name || user?.email || "Usuario",
        usuario_email: user?.email || "",
        asunto: asunto.trim(),
        modulo,
        prioridad,
        descripcion: descripcion.trim(),
        estado: "Abierto",
        respuesta_propietario: "",
      });
      toast.success("Ticket enviado al propietario del CRM.");
      window.dispatchEvent(new Event("medicapp:tickets-cambio"));
      setAsunto("");
      setDescripcion("");
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const responderTicket = async (ticket, nuevoEstado) => {
    const resp = (respuestas[ticket.id] ?? ticket.respuesta_propietario ?? "").trim();
    await base44.entities.Ticket.update(ticket.id, {
      estado: nuevoEstado || ticket.estado,
      respuesta_propietario: resp,
      respondido_en: new Date().toISOString(),
    });
    toast.success("Ticket actualizado.");
    window.dispatchEvent(new Event("medicapp:tickets-cambio"));
    cargar();
  };

  return (
    <div>
      <PageHeader
        eyebrow={vistaPropietario ? "Soporte técnico · Propietario" : "Soporte al cliente"}
        title={vistaPropietario ? "Tickets y fallas reportadas" : "Soporte y tickets"}
        description={
          vistaPropietario
            ? "Mensajes y reportes enviados por los centros clientes. Responde y marca como resuelto."
            : "Reporta cualquier falla o solicitud al propietario de MedicApp y haz seguimiento aquí."
        }
      />

      <div className={cn("grid gap-5", !vistaPropietario && "lg:grid-cols-[380px_1fr]")}>
        {!vistaPropietario && (
          <form onSubmit={crearTicket} className="surface h-fit space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <MessageSquarePlus className="h-4 w-4 text-primary" /> Nuevo ticket de soporte
            </h2>
            <Field label="Asunto">
              <TextInput
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Ej: Error al emitir orden / Duda en inventario"
                required
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Área afectada">
                <Select value={modulo} onChange={(e) => setModulo(e.target.value)}>
                  {MODULOS_TICKET.map((m) => <option key={m}>{m}</option>)}
                </Select>
              </Field>
              <Field label="Prioridad">
                <Select value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
                  <option>Baja</option>
                  <option>Media</option>
                  <option>Alta</option>
                  <option>Urgente</option>
                </Select>
              </Field>
            </div>
            <Field label="Descripción detallada">
              <TextArea
                rows={4}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Describe qué ocurrió y en qué pantalla estabas…"
                required
              />
            </Field>
            <Button type="submit" disabled={enviando} className="w-full">
              <Send className="h-3.5 w-3.5" /> {enviando ? "Enviando…" : "Enviar ticket al propietario"}
            </Button>
            {asunto.trim() && (
              <a
                href={`mailto:?subject=${encodeURIComponent(`[Ticket MedicApp · ${centro?.nombre || ""}] ${asunto}`)}&body=${encodeURIComponent(`Área: ${modulo}\nPrioridad: ${prioridad}\nUsuario: ${user?.email || ""}\n\n${descripcion}`)}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-[11.5px] font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Mail className="h-3.5 w-3.5" /> También notificar por correo
              </a>
            )}
          </form>
        )}

        <div className="space-y-3">
          {cargando ? (
            <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />
          ) : tickets.length === 0 ? (
            <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
              <LifeBuoy className="h-7 w-7 text-muted-foreground/50" />
              <p className="text-[13px] font-medium">Sin tickets registrados</p>
              <p className="text-[12px] text-muted-foreground">
                {vistaPropietario
                  ? "Cuando un cliente reporte una falla aparecerá aquí."
                  : "Si tienes algún inconveniente, crea un ticket a la izquierda."}
              </p>
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="surface space-y-2.5 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", ESTADO_STYLE[t.estado] || ESTADO_STYLE.Abierto)}>
                        {t.estado}
                      </span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-semibold">{t.prioridad}</span>
                      <span className="text-[11px] text-muted-foreground">{t.modulo}</span>
                    </div>
                    <h3 className="mt-1 text-[14px] font-semibold">{t.asunto}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {t.centro_nombre} · {t.usuario_nombre} ({t.usuario_email}) · {fmtFecha(t.created_date)}
                    </p>
                  </div>
                </div>
                <p className="rounded-lg bg-secondary/50 px-3 py-2 text-[12.5px] whitespace-pre-line">{t.descripcion}</p>

                {t.respuesta_propietario && !vistaPropietario && (
                  <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-[12px]">
                    <p className="font-semibold text-primary">Respuesta de soporte MedicApp:</p>
                    <p className="mt-0.5 whitespace-pre-line">{t.respuesta_propietario}</p>
                  </div>
                )}

                {vistaPropietario && (
                  <div className="space-y-2 border-t border-border pt-2.5">
                    <TextArea
                      rows={2}
                      placeholder="Escribe una respuesta o solución para el cliente…"
                      value={respuestas[t.id] ?? t.respuesta_propietario ?? ""}
                      onChange={(e) => setRespuestas((p) => ({ ...p, [t.id]: e.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => responderTicket(t, "En revisión")}>
                        <Clock className="h-3.5 w-3.5" /> Marcar En revisión
                      </Button>
                      <Button onClick={() => responderTicket(t, "Resuelto")}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Responder y Resolver
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
