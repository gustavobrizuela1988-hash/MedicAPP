import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle, Building2, CheckCheck, Clock, MessageSquare, Phone,
  Search, Send, Sparkles, StickyNote, UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { asegurarLeadsSaaS, COLUMNAS_PIPELINE, PLANTILLAS_VENTAS } from "@/lib/saasData";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/saas-bandeja")({ component: SaasBandeja });

function SaasBandeja() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [activoId, setActivoId] = useState(null);
  const [filtro, setFiltro] = useState("todo");
  const [q, setQ] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);
  const [tabCentro, setTabCentro] = useState("conversacion");
  const [modoNota, setModoNota] = useState(false);
  const [texto, setTexto] = useState("");
  const [convirtiendo, setConvirtiendo] = useState(false);

  const cargar = async () => {
    const items = await asegurarLeadsSaaS();
    setLeads(items);
    if (!activoId && items[0]) setActivoId(items[0].id);
  };

  useEffect(() => {
    cargar();
  }, []);

  const hoy = new Date().toISOString().slice(0, 10);

  const filtrados = useMemo(() => {
    const txt = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (filtro === "no_leidos" && !l.no_leido) return false;
      if (filtro === "pendiente" && !l.pendiente_respuesta) return false;
      if (filtro === "demo_hoy" && l.fecha_demo !== hoy) return false;
      if (txt && ![l.nombre, l.consultorio, l.especialidad, l.ultimo_mensaje].some((v) => String(v || "").toLowerCase().includes(txt))) {
        return false;
      }
      return true;
    });
  }, [leads, filtro, q, hoy]);

  const activo = leads.find((l) => l.id === activoId) || filtrados[0] || null;

  const toggleSeleccion = (id) =>
    setSeleccionados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const marcarLeidosLote = async () => {
    for (const id of seleccionados) {
      await base44.entities.LeadMedico.update(id, { no_leido: false });
    }
    setLeads((prev) => prev.map((l) => (seleccionados.includes(l.id) ? { ...l, no_leido: false } : l)));
    setSeleccionados([]);
    toast.success("Conversaciones marcadas como leídas.");
  };

  const enviarMensaje = async (e) => {
    e.preventDefault();
    if (!activo || !texto.trim()) return;
    const nuevoMsg = {
      id: `msg_${Date.now()}`,
      tipo: modoNota ? "nota" : "saliente",
      autor: modoNota ? "Nota interna" : "Gustavo Brizuela",
      texto: texto.trim(),
      hora: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const mensajes = [...(activo.mensajes || []), nuevoMsg];
    const patch = {
      mensajes,
      no_leido: false,
      ...(modoNota ? {} : { ultimo_mensaje: texto.trim(), ultimo_mensaje_hora: "Ahora", pendiente_respuesta: false }),
    };
    await base44.entities.LeadMedico.update(activo.id, patch);
    setLeads((prev) => prev.map((l) => (l.id === activo.id ? { ...l, ...patch } : l)));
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
                message: texto.trim(),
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
                message: texto.trim(),
              }),
            });
          } else {
            const num = String(activo.telefono).replace(/[^\d]/g, "");
            if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto.trim())}`, "_blank", "noopener,noreferrer");
          }
        })
        .catch(() => {});
    }
    setTexto("");
    setModoNota(false);
  };

  const actualizarCampo = async (patch) => {
    if (!activo) return;
    await base44.entities.LeadMedico.update(activo.id, patch);
    setLeads((prev) => prev.map((l) => (l.id === activo.id ? { ...l, ...patch } : l)));
  };

  const convertirEnClinica = async () => {
    if (!activo) return;
    setConvirtiendo(true);
    try {
      const centro = await base44.entities.Centro.create({
        nombre: activo.consultorio || `Consultorio ${activo.nombre}`,
        tipo: activo.consultorios_num > 1 ? "Clínica" : "Consultorio",
        modulo: activo.modulo_interes || "clinica",
        estado: "Activo",
        especialidades: [activo.especialidad || "Medicina General"],
        todas_especialidades: false,
        ciudad: activo.ciudad || "",
        telefono: activo.telefono || "",
        correo: activo.email || "",
        contacto_nombre: activo.nombre,
        admin_email: activo.email || `${activo.id}@clinica.local`,
        fecha_alta: hoy,
        mensualidad: Number(activo.mrr_estimado || 59),
      });
      await base44.entities.Especialidad.create({
        nombre: activo.especialidad || "Medicina General",
        centro_id: centro.id,
        activa: true,
        orden: 1,
      });
      if (activo.email) {
        await base44.entities.User.create({
          email: activo.email.toLowerCase(),
          password: "Medic2026!",
          full_name: activo.nombre,
          role: "user",
          cargo: "Administrador",
          centro_id: centro.id,
        });
      }
      await actualizarCampo({ etapa: "Cerrado/Pago", convertido_centro_id: centro.id });
      toast.success(`¡${centro.nombre} creada como Clínica Activa! Clave inicial: Medic2026!`);
    } finally {
      setConvirtiendo(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Bandeja omnicanal · Ventas MedicApp"
        title="Bandeja Comercial"
        description="Conversaciones de WhatsApp, notas internas, transcripciones y conversión directa a Clínica Activa."
      />

      <div className="grid gap-3 lg:grid-cols-[310px_1fr_320px]">
        {/* Columna Izquierda: Lista y Filtros */}
        <div className="surface flex h-[640px] flex-col overflow-hidden">
          <div className="space-y-2 border-b border-border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <TextInput className="h-8 pl-8 text-[12px]" placeholder="Buscar médico o mensaje…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                { id: "todo", label: "Todo" },
                { id: "no_leidos", label: "No leídos" },
                { id: "pendiente", label: "Pendiente" },
                { id: "demo_hoy", label: "Demo hoy" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFiltro(f.id)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                    filtro === f.id ? "bg-amber-500/15 text-amber-800" : "bg-secondary text-muted-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {seleccionados.length > 0 && (
              <button
                onClick={marcarLeidosLote}
                className="flex w-full items-center justify-center gap-1 rounded-lg bg-amber-500/15 py-1 text-[11px] font-semibold text-amber-800"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Marcar {seleccionados.length} como leídos
              </button>
            )}
          </div>

          <ul className="flex-1 divide-y divide-border/70 overflow-y-auto">
            {filtrados.map((l) => (
              <li
                key={l.id}
                className={cn(
                  "flex items-start gap-2 px-3 py-2.5 transition-colors hover:bg-secondary/40",
                  activo?.id === l.id && "border-l-2 border-amber-500 bg-amber-500/10"
                )}
              >
                <input
                  type="checkbox"
                  checked={seleccionados.includes(l.id)}
                  onChange={() => toggleSeleccion(l.id)}
                  className="mt-1"
                />
                <button type="button" onClick={() => setActivoId(l.id)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[12.5px] font-semibold">{l.nombre}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{l.ultimo_mensaje_hora}</span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">{l.especialidad} · {l.consultorio}</p>
                  <p className="mt-0.5 truncate text-[11.5px] text-foreground/80">{l.ultimo_mensaje}</p>
                </button>
                {l.no_leido && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />}
              </li>
            ))}
          </ul>
        </div>

        {/* Columna Centro: Hilo WhatsApp + Notas + Compositor */}
        <div className="surface flex h-[640px] flex-col overflow-hidden">
          {!activo ? (
            <div className="grid flex-1 place-items-center text-[13px] text-muted-foreground">Selecciona una conversación</div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <p className="text-[14px] font-semibold">{activo.nombre}</p>
                  <p className="text-[11px] text-muted-foreground">{activo.consultorio} · {activo.telefono}</p>
                </div>
                <div className="flex rounded-lg border border-border p-0.5 text-[11.5px]">
                  <button
                    onClick={() => setTabCentro("conversacion")}
                    className={cn("rounded-md px-2.5 py-1 font-semibold", tabCentro === "conversacion" ? "bg-amber-500/15 text-amber-800" : "text-muted-foreground")}
                  >
                    Conversaciones
                  </button>
                  <button
                    onClick={() => setTabCentro("actividad")}
                    className={cn("rounded-md px-2.5 py-1 font-semibold", tabCentro === "actividad" ? "bg-amber-500/15 text-amber-800" : "text-muted-foreground")}
                  >
                    Actividad
                  </button>
                </div>
              </div>

              {activo.ventana_24h_expirada && (
                <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[11.5px] font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Ventana de 24h de WhatsApp Cloud cerrada. Usa una plantilla aprobada para reactivar al médico.
                </div>
              )}

              {tabCentro === "conversacion" ? (
                <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                  {(activo.mensajes || []).map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "max-w-[85%] rounded-xl px-3.5 py-2.5 text-[12.5px]",
                        m.tipo === "saliente" && "ml-auto bg-primary text-primary-foreground",
                        m.tipo === "entrante" && "bg-secondary/70 text-foreground",
                        m.tipo === "nota" && "mx-auto max-w-full border border-amber-500/30 bg-amber-500/10 text-amber-900",
                        m.tipo === "transcripcion" && "mx-auto max-w-full border border-sky-500/30 bg-sky-500/10 text-sky-900"
                      )}
                    >
                      <p className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold opacity-75">
                        {m.tipo === "nota" && <StickyNote className="h-3 w-3" />}
                        {m.tipo === "transcripcion" && <Phone className="h-3 w-3" />}
                        {m.autor} · {m.hora}
                      </p>
                      <p className="whitespace-pre-line">{m.texto}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 space-y-2 overflow-y-auto p-4 text-[12px]">
                  <p className="rounded-lg bg-secondary/50 p-3">WhatsApp enviados/recibidos: <strong>{activo.actividades?.whatsapp || 0}</strong></p>
                  <p className="rounded-lg bg-secondary/50 p-3">Llamadas registradas: <strong>{activo.actividades?.llamada || 0}</strong></p>
                  <p className="rounded-lg bg-secondary/50 p-3">Notas internas: <strong>{activo.actividades?.nota || 0}</strong></p>
                  <p className="rounded-lg bg-secondary/50 p-3">Tareas comerciales: <strong>{activo.actividades?.tarea || 0}</strong></p>
                </div>
              )}

              <div className="border-t border-border p-3">
                <div className="mb-2 flex flex-wrap gap-1">
                  {PLANTILLAS_VENTAS.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setTexto(pl.texto.replace("{NOMBRE}", activo.nombre.replace(/^Dr(a)?\.\s*/i, "")))}
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-medium hover:bg-secondary"
                    >
                      <Sparkles className="h-2.5 w-2.5 text-amber-600" /> {pl.titulo}
                    </button>
                  ))}
                </div>
                <form onSubmit={enviarMensaje} className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModoNota((v) => !v)}
                    className={cn(
                      "rounded-lg border px-2.5 text-[11px] font-semibold",
                      modoNota ? "border-amber-500 bg-amber-500/15 text-amber-800" : "border-border text-muted-foreground"
                    )}
                    title="Alternar nota interna"
                  >
                    <StickyNote className="h-4 w-4" />
                  </button>
                  <TextInput
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder={modoNota ? "Escribir nota interna (solo equipo)…" : "Responder por WhatsApp / CRM…"}
                  />
                  <Button type="submit">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>

        {/* Columna Derecha: Detalles del Lead Médico */}
        <div className="surface flex h-[640px] flex-col justify-between overflow-y-auto p-4">
          {!activo ? (
            <p className="text-[12px] text-muted-foreground">Sin lead seleccionado.</p>
          ) : (
            <div className="space-y-3.5">
              <div>
                <p className="eyebrow">Detalles del Lead Médico</p>
                <h3 className="mt-1 text-[15px] font-semibold">{activo.nombre}</h3>
                <p className="text-[11.5px] text-muted-foreground">{activo.email}</p>
              </div>

              <div className="flex flex-wrap gap-1">
                {(activo.etiquetas || []).map((tag) => (
                  <span key={tag} className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                    {tag}
                  </span>
                ))}
              </div>

              <Field label="Etapa en Pipeline">
                <Select value={activo.etapa} onChange={(e) => actualizarCampo({ etapa: e.target.value })}>
                  {COLUMNAS_PIPELINE.map((col) => <option key={col}>{col}</option>)}
                </Select>
              </Field>

              <Field label="Responsable comercial">
                <TextInput
                  value={activo.responsable || ""}
                  onChange={(e) => actualizarCampo({ responsable: e.target.value })}
                />
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="# Consultorios">
                  <TextInput
                    type="number"
                    value={activo.consultorios_num ?? 1}
                    onChange={(e) => actualizarCampo({ consultorios_num: Number(e.target.value) || 1 })}
                  />
                </Field>
                <Field label="Pacientes / mes">
                  <TextInput
                    type="number"
                    value={activo.volumen_pacientes ?? 100}
                    onChange={(e) => actualizarCampo({ volumen_pacientes: Number(e.target.value) || 0 })}
                  />
                </Field>
              </div>

              <div className="rounded-xl bg-secondary/50 p-3 text-[11.5px] space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-600" /> Historial & Onboarding
                </p>
                <p className="text-muted-foreground">Plan interés: <strong className="text-foreground">${activo.mrr_estimado}/mes</strong></p>
                <p className="text-muted-foreground">Próxima Demo: <strong className="text-foreground">{activo.fecha_demo || "Por agendar"}</strong></p>
              </div>
            </div>
          )}

          {activo && (
            <div className="pt-3 border-t border-border">
              {activo.convertido_centro_id ? (
                <Button variant="outline" className="w-full" onClick={() => navigate({ to: "/plataforma" })}>
                  <UserCheck className="h-4 w-4 text-emerald-600" /> Ya es Clínica Activa (Ver)
                </Button>
              ) : (
                <Button onClick={convertirEnClinica} disabled={convirtiendo} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                  <Building2 className="h-4 w-4" /> {convirtiendo ? "Creando clínica…" : "Convertir en Clínica Activa"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
