import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle, Calendar, CheckCheck, FileText, Paperclip, QrCode,
  Search, Send, Sparkles, StickyNote, UserRound, Wifi, WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { conCentro, filtroCentro } from "@/lib/centroActual";
import useCentroActivo from "@/hooks/useCentroActivo";
import PageHeader from "@/components/PageHeader";
import { Button, Select, TextInput } from "@/components/forms/FormField";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/whatsapp")({ component: BandejaWhatsApp });

const PLANTILLAS_CLINICA = [
  {
    id: "cit",
    titulo: "Recordatorio de cita",
    texto: "Hola {PACIENTE}, le recordamos su cita médica confirmada en nuestro consultorio. Por favor llegar 10 minutos antes.",
  },
  {
    id: "ubi",
    titulo: "Ubicación del consultorio",
    texto: "Estamos ubicados en nuestra sede principal. Si necesita indicaciones exactas o estacionamiento, escríbanos por aquí.",
  },
  {
    id: "ped",
    titulo: "Instrucciones pediátricas",
    texto: "Hola, recuerde traer la tarjeta de vacunación y exámenes previos del paciente para su control pediátrico.",
  },
];

const SEED_CHATS_CLINICA = [
  {
    paciente_nombre: "María Fernanda Rojas (Rep. Sofía Rojas)",
    telefono: "+58 414-1234567",
    edad_peso: "4 años · 16.5 kg",
    alergias: "Penicilina",
    medico_asignado: "Dr. Carlos Rivas",
    asignado_a: "Secretaría",
    estado_filtro: "por_confirmar",
    no_leido: true,
    ventana_24h_expirada: false,
    etiquetas: ["Control Niño Sano", "Vacuna Pendiente"],
    ultimo_mensaje: "Buenos días, confirmo la cita de Sofía para hoy a las 3:00 pm.",
    ultimo_hora: "09:45",
    mensajes: [
      { id: "c1", tipo: "paciente", autor: "María Fernanda Rojas", texto: "Buenos días, confirmo la cita de Sofía para hoy a las 3:00 pm.", hora: "09:45" },
      { id: "c2", tipo: "nota", autor: "Nota interna (Secretaría)", texto: "Recordar al Doctor revisar esquema de vacuna Pentavalente.", hora: "09:47" },
    ],
  },
  {
    paciente_nombre: "Luis Alberto Marcano",
    telefono: "+58 416-7788990",
    edad_peso: "62 años · 78 kg",
    alergias: "AINEs",
    medico_asignado: "Dr. Carlos Rivas",
    asignado_a: "Doctor",
    estado_filtro: "reposo_informe",
    no_leido: true,
    ventana_24h_expirada: true,
    etiquetas: ["Reposo Activo", "Pendiente de pago"],
    ultimo_mensaje: "Buenas tardes, ¿me podrían enviar el informe médico en PDF por aquí?",
    ultimo_hora: "Ayer",
    mensajes: [
      { id: "c3", tipo: "paciente", autor: "Luis Alberto Marcano", texto: "Buenas tardes, ¿me podrían enviar el informe médico en PDF por aquí?", hora: "Ayer 16:10" },
    ],
  },
];

function BandejaWhatsApp() {
  const { centro } = useCentroActivo();
  const [chats, setChats] = useState([]);
  const [activoId, setActivoId] = useState(null);
  const [filtro, setFiltro] = useState("todo");
  const [asignado, setAsignado] = useState("Todos");
  const [q, setQ] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);
  const [tabCentro, setTabCentro] = useState("conversacion");
  const [modoNota, setModoNota] = useState(false);
  const [texto, setTexto] = useState("");
  const [conectado, setConectado] = useState(true);
  const fileRef = useRef(null);

  const cargar = async () => {
    const f = await filtroCentro();
    const page = await base44.entities.ChatClinica.filter(f, { limit: 100 });
    let items = page?.items || [];
    if (items.length === 0 && centro?.id) {
      items = await base44.entities.ChatClinica.bulkCreate(
        SEED_CHATS_CLINICA.map((c) => ({ ...c, centro_id: centro.id }))
      );
    }
    setChats(items);
    if (!activoId && items[0]) setActivoId(items[0].id);
  };

  useEffect(() => {
    cargar();
  }, [centro?.id]);

  const filtrados = useMemo(() => {
    const txt = q.trim().toLowerCase();
    return chats.filter((c) => {
      if (filtro === "sin_leer" && !c.no_leido) return false;
      if (filtro === "por_confirmar" && c.estado_filtro !== "por_confirmar") return false;
      if (filtro === "reposo_informe" && c.estado_filtro !== "reposo_informe") return false;
      if (asignado === "Sin asignar" && c.asignado_a) return false;
      if (asignado !== "Todos" && asignado !== "Sin asignar" && c.asignado_a !== asignado) return false;
      if (txt && ![c.paciente_nombre, c.telefono, c.ultimo_mensaje].some((v) => String(v || "").toLowerCase().includes(txt))) {
        return false;
      }
      return true;
    });
  }, [chats, filtro, asignado, q]);

  const activo = chats.find((c) => c.id === activoId) || filtrados[0] || null;

  const enviar = async (e, adjuntoNombre = "") => {
    e?.preventDefault();
    const contenido = adjuntoNombre ? `📎 Archivo adjunto: ${adjuntoNombre}` : texto.trim();
    if (!activo || !contenido) return;
    const msg = {
      id: `m_${Date.now()}`,
      tipo: modoNota ? "nota" : "clinica",
      autor: modoNota ? "Nota interna" : "Clínica",
      texto: contenido,
      hora: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const mensajes = [...(activo.mensajes || []), msg];
    const patch = {
      mensajes,
      no_leido: false,
      ...(modoNota ? {} : { ultimo_mensaje: contenido, ultimo_hora: "Ahora" }),
    };
    await base44.entities.ChatClinica.update(activo.id, patch);
    setChats((prev) => prev.map((c) => (c.id === activo.id ? { ...c, ...patch } : c)));
    if (!modoNota && activo.telefono) {
      base44.entities.ConfiguracionWhatsApp.list({ limit: 1 })
        .then(async (p) => {
          const cfg = (p?.items || [])[0];
          if (cfg?.bridge_url) {
            await fetch("/api/whatsapp", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "send_bridge",
                bridgeUrl: cfg.bridge_url,
                bridgeApiKey: cfg.bridge_key,
                instanceName: cfg.instance_name || "medicapp",
                to: activo.telefono,
                message: contenido,
              }),
            });
          } else if (cfg?.phone_id && cfg?.token && String(cfg.token).startsWith("EAA")) {
            await fetch("/api/whatsapp", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                phoneNumberId: cfg.phone_id,
                accessToken: cfg.token,
                to: activo.telefono,
                message: contenido,
              }),
            });
          } else {
            const num = String(activo.telefono).replace(/[^\d]/g, "");
            if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent(contenido)}`, "_blank", "noopener,noreferrer");
          }
        })
        .catch(() => {});
    }
    if (!adjuntoNombre) setTexto("");
    setModoNota(false);
  };

  const toggleSel = (id) =>
    setSeleccionados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const marcarLeidos = async () => {
    for (const id of seleccionados) {
      await base44.entities.ChatClinica.update(id, { no_leido: false });
    }
    setChats((prev) => prev.map((c) => (seleccionados.includes(c.id) ? { ...c, no_leido: false } : c)));
    setSeleccionados([]);
    toast.success("Chats marcados como leídos.");
  };

  return (
    <div>
      <PageHeader
        eyebrow={`WhatsApp del Consultorio · ${centro?.nombre || "Centro"}`}
        title="Bandeja de Entrada de WhatsApp"
        description="Atiende a pacientes y representantes directamente desde tu CRM sin usar el teléfono físico."
      >
        <button
          type="button"
          onClick={() => setConectado((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold",
            conectado ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {conectado ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {conectado ? "WhatsApp Conectado" : "Desconectado · Reconectar QR"}
        </button>
      </PageHeader>

      <div className="grid gap-3 lg:grid-cols-[310px_1fr_300px]">
        {/* Columna Izquierda */}
        <div className="surface flex h-[620px] flex-col overflow-hidden">
          <div className="space-y-2 border-b border-border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <TextInput className="h-8 pl-8 text-[12px]" placeholder="Paciente, representante o teléfono…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select className="h-8 py-0 text-[11.5px]" value={asignado} onChange={(e) => setAsignado(e.target.value)}>
              <option value="Todos">Asignación: Todos</option>
              <option value="Sin asignar">Sin asignar</option>
              <option value="Secretaría">Secretaría</option>
              <option value="Doctor">Doctor</option>
            </Select>
            <div className="flex flex-wrap gap-1">
              {[
                { id: "todo", label: "Todo" },
                { id: "sin_leer", label: "Sin leer" },
                { id: "por_confirmar", label: "Por confirmar" },
                { id: "reposo_informe", label: "Reposo/Informe" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFiltro(f.id)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                    filtro === f.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {seleccionados.length > 0 && (
              <button onClick={marcarLeidos} className="flex w-full items-center justify-center gap-1 rounded-lg bg-primary/10 py-1 text-[11px] font-semibold text-primary">
                <CheckCheck className="h-3.5 w-3.5" /> Marcar {seleccionados.length} leídos
              </button>
            )}
          </div>

          <ul className="flex-1 divide-y divide-border/70 overflow-y-auto">
            {filtrados.map((c) => (
              <li key={c.id} className={cn("flex items-start gap-2 px-3 py-2.5 hover:bg-secondary/40", activo?.id === c.id && "bg-primary/8")}>
                <input type="checkbox" checked={seleccionados.includes(c.id)} onChange={() => toggleSel(c.id)} className="mt-1" />
                <button type="button" onClick={() => setActivoId(c.id)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[12.5px] font-semibold">{c.paciente_nombre}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{c.ultimo_hora}</span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">{c.telefono} · {c.asignado_a || "Sin asignar"}</p>
                  <p className="mt-0.5 truncate text-[11.5px]">{c.ultimo_mensaje}</p>
                </button>
                {c.no_leido && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </li>
            ))}
          </ul>
        </div>

        {/* Columna Central */}
        <div className="surface flex h-[620px] flex-col overflow-hidden">
          {!activo ? (
            <div className="grid flex-1 place-items-center text-[13px] text-muted-foreground">Selecciona un chat de paciente</div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold">{activo.paciente_nombre}</p>
                  <p className="text-[11px] text-muted-foreground">{activo.telefono}</p>
                </div>
                <div className="flex rounded-lg border border-border p-0.5 text-[11.5px]">
                  <button onClick={() => setTabCentro("conversacion")} className={cn("rounded-md px-2.5 py-1 font-semibold", tabCentro === "conversacion" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                    Conversaciones
                  </button>
                  <button onClick={() => setTabCentro("actividad")} className={cn("rounded-md px-2.5 py-1 font-semibold", tabCentro === "actividad" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                    Actividad
                  </button>
                </div>
              </div>

              {activo.ventana_24h_expirada && (
                <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[11.5px] font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Han pasado más de 24h sin respuesta del paciente. Usa una plantilla rápida para reactivar.
                </div>
              )}

              {tabCentro === "conversacion" ? (
                <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                  {(activo.mensajes || []).map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "max-w-[85%] rounded-xl px-3.5 py-2.5 text-[12.5px]",
                        m.tipo === "clinica" && "ml-auto bg-primary text-primary-foreground",
                        m.tipo === "paciente" && "bg-secondary/70 text-foreground",
                        m.tipo === "nota" && "mx-auto max-w-full border border-amber-500/30 bg-amber-500/10 text-amber-900"
                      )}
                    >
                      <p className="mb-0.5 text-[10px] font-semibold opacity-75">{m.autor} · {m.hora}</p>
                      <p className="whitespace-pre-line">{m.texto}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 space-y-2 overflow-y-auto p-4 text-[12px]">
                  <p className="rounded-lg bg-secondary/50 p-3">Médico asignado: <strong>{activo.medico_asignado}</strong></p>
                  <p className="rounded-lg bg-secondary/50 p-3">Estado: <strong>{activo.etiquetas?.join(", ") || "Sin etiquetas"}</strong></p>
                </div>
              )}

              <div className="border-t border-border p-3">
                <div className="mb-2 flex flex-wrap gap-1">
                  {PLANTILLAS_CLINICA.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setTexto(pl.texto.replace("{PACIENTE}", activo.paciente_nombre.split(" ")[0]))}
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-medium hover:bg-secondary"
                    >
                      <Sparkles className="h-2.5 w-2.5 text-primary" /> {pl.titulo}
                    </button>
                  ))}
                </div>
                <form onSubmit={(e) => enviar(e)} className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-border px-2.5 text-muted-foreground hover:bg-secondary"
                    title="Adjuntar PDF o imagen"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) enviar(null, f.name);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setModoNota((v) => !v)}
                    className={cn("rounded-lg border px-2.5", modoNota ? "border-amber-500 bg-amber-500/15 text-amber-800" : "border-border text-muted-foreground")}
                    title="Nota interna entre secretaría y doctor"
                  >
                    <StickyNote className="h-4 w-4" />
                  </button>
                  <TextInput
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder={modoNota ? "Nota interna (solo clínica)…" : "Escribe un mensaje al paciente…"}
                  />
                  <Button type="submit">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>

        {/* Columna Derecha */}
        <div className="surface flex h-[620px] flex-col justify-between overflow-y-auto p-4">
          {!activo ? (
            <p className="text-[12px] text-muted-foreground">Sin contacto seleccionado.</p>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="eyebrow">Ficha rápida del paciente</p>
                <h3 className="mt-1 text-[14.5px] font-semibold">{activo.paciente_nombre}</h3>
                <p className="text-[11.5px] text-muted-foreground">{activo.edad_peso}</p>
              </div>

              {activo.alergias && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11.5px] font-semibold text-destructive">
                  ⚠ Alergias: {activo.alergias}
                </div>
              )}

              <div className="flex flex-wrap gap-1">
                {(activo.etiquetas || []).map((tag) => (
                  <span key={tag} className="rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="rounded-xl bg-secondary/50 p-3 text-[11.5px] space-y-1">
                <p>Médico: <strong>{activo.medico_asignado || "Por asignar"}</strong></p>
                <p>Responsable chat: <strong>{activo.asignado_a || "Sin asignar"}</strong></p>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="field-label">Accesos directos</p>
                <Link to="/pacientes" className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[12px] font-semibold hover:bg-secondary">
                  <UserRound className="h-3.5 w-3.5 text-primary" /> Ver expediente
                </Link>
                <Link to="/agenda" className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[12px] font-semibold hover:bg-secondary">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Agendar / Reprogramar cita
                </Link>
                <Link to="/consultas/nueva" className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[12px] font-semibold hover:bg-secondary">
                  <FileText className="h-3.5 w-3.5 text-primary" /> Emitir informe / reposo
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
