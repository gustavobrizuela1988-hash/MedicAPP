import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChevronLeft, ChevronRight, Download, ExternalLink, Link2, MessageCircle, Plus, QrCode, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { catalogo, conReintento } from "@/lib/catalogo";
import { centroIdActual, filtroCentro } from "@/lib/centroActual";
import { QrLocal } from "@/components/ui/qr-local";
import PageHeader from "@/components/PageHeader";
import CitaForm from "@/components/agenda/CitaForm";
import { Button, Select } from "@/components/forms/FormField";
import {
  CENTRO, ESTADOS_CITA, PLANTILLA_WHATSAPP_DEFAULT, fmtFechaLarga, renderPlantilla, toISODate, waLink,
} from "@/lib/clinica";

export const Route = createFileRoute("/_authed/agenda")({ component: Agenda });

function Agenda() {
  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [citas, setCitas] = useState([]);
  const [citasWeb, setCitasWeb] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [config, setConfig] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [centroId, setCentroId] = useState("");
  const [mostrarQrCitas, setMostrarQrCitas] = useState(false);

  const cargarCitas = async () => {
    const f = await filtroCentro();
    const hoy = toISODate(new Date());
    const [page, webPage] = await Promise.all([
      conReintento(() =>
        base44.entities.Cita.filter({ ...f, fecha_cita: fecha }, { sort: "hora_cita", limit: 100 })
      ),
      conReintento(() =>
        base44.entities.Cita.filter({ ...f, fecha_cita: { $gte: hoy } }, { sort: "fecha_cita", limit: 50 })
      ),
    ]);
    setCitas(page?.items || []);
    setCitasWeb(
      (webPage?.items || []).filter(
        (c) => (c.origen_web || String(c.notas || "").includes("24/7")) && c.estado_cita === "Programada"
      )
    );
  };

  useEffect(() => {
    cargarCitas();
  }, [fecha]);

  useEffect(() => {
    centroIdActual().then((id) => setCentroId(id || ""));
    Promise.all([
      catalogo.pacientes(),
      catalogo.medicos(),
      catalogo.especialidades(),
      catalogo.configuracion(),
    ]).then(([p, m, e, c]) => {
      setPacientes(p);
      setMedicos(m);
      setEspecialidades(e);
      setConfig(c);
    });
  }, []);

  const moverDia = (delta) => {
    const d = new Date(fecha);
    d.setDate(d.getDate() + delta);
    setFecha(toISODate(d));
  };

  const cambiarEstado = async (cita, estado) => {
    await base44.entities.Cita.update(cita.id, { estado_cita: estado });
    cargarCitas();
  };

  const enviarWhatsApp = async (cita) => {
    const plantilla = config?.plantilla_whatsapp || PLANTILLA_WHATSAPP_DEFAULT;
    const notasLimpias =
      cita.notas && !String(cita.notas).includes("enlace web 24/7") ? cita.notas : "";
    const telDoc = medicos.find((m) => m.id === cita.medico_id)?.telefono || config?.telefono || CENTRO.telefono;
    const mensaje = renderPlantilla(plantilla, {
      PACIENTE: cita.paciente_nombre,
      FECHA: fmtFechaLarga(cita.fecha_cita),
      HORA: cita.hora_cita,
      TIPO: cita.tipo_atencion,
      ESPECIALIDAD: cita.especialidad,
      MEDICO: cita.medico_nombre,
      NOTAS: notasLimpias,
      TEL_DOCTOR: telDoc,
    });
    const url = waLink(cita.paciente_telefono, mensaje);
    if (!url) return;
    window.open(url, "_blank", "noopener");
    await base44.entities.Cita.update(cita.id, { recordatorio_enviado: true });
    cargarCitas();
  };

  const agendarPath = centroId ? `/agendar/${centroId}` : "/agendar";
  const agendarUrl =
    typeof window !== "undefined" ? `${window.location.origin}${agendarPath}` : `https://medicapp-352v.vercel.app${agendarPath}`;

  return (
    <div>
      <PageHeader
        eyebrow="Agenda y seguimiento"
        title="Agenda de citas"
        description="Recordatorios dinámicos por WhatsApp y control del estado de cada cita."
      >
        <Button
          variant="outline"
          onClick={async () => {
            await navigator.clipboard?.writeText(agendarUrl);
            toast.success("Enlace de autoagendamiento 24/7 copiado: " + agendarUrl);
          }}
        >
          <Link2 className="h-3.5 w-3.5" /> Copiar enlace citas 24/7
        </Button>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Nueva cita
        </Button>
      </PageHeader>

      <div className="surface mb-4 flex flex-wrap items-center justify-between gap-3 border-primary/25 bg-primary/5 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-foreground">
            Citas 24/7: Autoagendamiento para pacientes (cae directo en esta agenda)
          </p>
          <p className="truncate font-mono text-[11px] text-primary">{agendarUrl}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMostrarQrCitas((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11.5px] font-semibold hover:bg-secondary"
          >
            <QrCode className="h-3.5 w-3.5 text-primary" /> {mostrarQrCitas ? "Ocultar QR" : "Ver QR 24/7"}
          </button>
          <a
            href={agendarPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Probar como paciente
          </a>
        </div>
        {mostrarQrCitas && (
          <div className="mt-2 flex w-full flex-wrap items-center gap-4 border-t border-border/60 pt-3">
            <div className="rounded-xl border border-border bg-white p-2">
              <QrLocal value={agendarUrl} size={140} />
            </div>
            <div className="max-w-md space-y-2">
              <p className="text-[12px] text-muted-foreground">
                Comparte este código QR en tu consultorio, Instagram o WhatsApp. El paciente lo escanea, elige especialidad, médico, fecha y hora, y la cita se registra automáticamente en esta agenda.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const QRCode = (await import("qrcode")).default;
                  const dataUrl = await QRCode.toDataURL(agendarUrl, { width: 400, margin: 2 });
                  const a = document.createElement("a");
                  a.href = dataUrl;
                  a.download = "QR-Citas-24-7-MedicApp.png";
                  a.click();
                }}
              >
                <Download className="h-3.5 w-3.5" /> Descargar QR (PNG)
              </Button>
            </div>
          </div>
        )}
      </div>

      {citasWeb.length > 0 && (
        <div className="surface mb-4 border-amber-500/30 bg-amber-500/5 p-4">
          <p className="mb-2 text-[12.5px] font-semibold text-amber-900">
            Solicitudes recibidas por Autoagendamiento 24/7 ({citasWeb.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {citasWeb.map((cw) => (
              <div key={cw.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{cw.paciente_nombre}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {cw.fecha_cita} · {cw.hora_cita} · {cw.especialidad} ({cw.medico_nombre})
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => setFecha(cw.fecha_cita)}
                    className="rounded-md border border-border px-2 py-1 text-[10.5px] font-semibold hover:bg-secondary"
                  >
                    Ver día
                  </button>
                  <button
                    type="button"
                    onClick={() => cambiarEstado(cw, "Confirmada")}
                    className="rounded-md bg-primary px-2 py-1 text-[10.5px] font-semibold text-primary-foreground"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="surface mb-4 flex items-center justify-between gap-2 px-4 py-3">
        <button onClick={() => moverDia(-1)} className="rounded-lg border border-border p-1.5 hover:bg-secondary" aria-label="Día anterior">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-[13.5px] font-semibold capitalize">{fmtFechaLarga(fecha)}</p>
          <p className="text-[11px] text-muted-foreground">{citas.length} cita(s) programada(s)</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="rounded-lg border border-border bg-card px-2 py-1.5 text-[12px]"
          />
          <button onClick={() => moverDia(1)} className="rounded-lg border border-border p-1.5 hover:bg-secondary" aria-label="Día siguiente">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {citas.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <CalendarDays className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin citas para este día</p>
          <Button variant="outline" onClick={() => setFormOpen(true)}>Agendar una cita</Button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {citas.map((c) => (
            <li key={c.id} className="surface p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-secondary px-2.5 py-1.5 text-center">
                    <p className="font-mono text-[13px] font-bold text-primary">{c.hora_cita}</p>
                    <p className="text-[9px] uppercase text-muted-foreground">{c.tipo_atencion}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-[13.5px] font-semibold">
                      {c.paciente_nombre}
                      {c.paciente_alergias && <AlertTriangle className="h-3.5 w-3.5 text-destructive" />}
                    </p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {c.especialidad} · {c.medico_nombre || "Sin médico"}
                    </p>
                    {c.notas && <p className="mt-0.5 truncate text-[11px] text-muted-foreground/80">{c.notas}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select className="w-[135px]" value={c.estado_cita} onChange={(e) => cambiarEstado(c, e.target.value)}>
                    {ESTADOS_CITA.map((e) => <option key={e}>{e}</option>)}
                  </Select>
                  <Button variant="outline" onClick={() => enviarWhatsApp(c)} disabled={!c.paciente_telefono}>
                    <MessageCircle className="h-3.5 w-3.5" /> {c.recordatorio_enviado ? "Reenviar" : "Enviar WhatsApp"}
                  </Button>
                  <Link
                    to="/consultas/nueva"
                    search={{ paciente: c.paciente_id }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Atender
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <CitaForm
        open={formOpen}
        onOpenChange={setFormOpen}
        pacientes={pacientes}
        medicos={medicos}
        especialidades={especialidades}
        fecha={fecha}
        onSaved={cargarCitas}
      />
    </div>
  );
}