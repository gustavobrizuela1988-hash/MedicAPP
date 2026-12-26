import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlarmClock, BellRing, RefreshCw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { catalogo, conReintento } from "@/lib/catalogo";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import CitaRecordatorio from "@/components/recordatorios/CitaRecordatorio";
import { enviarRecordatorioCorreo } from "@/lib/plataforma-fns";
import { conCentro, filtroCentro } from "@/lib/centroActual";
import {
  PLANTILLA_WHATSAPP_DEFAULT, addDays, fmtFecha, renderPlantilla, toISODate, waLink,
} from "@/lib/clinica";

export const Route = createFileRoute("/_authed/recordatorios")({ component: Recordatorios });

function Recordatorios() {
  const hoy = toISODate(new Date());
  const manana = toISODate(addDays(new Date(), 1));
  const diasAtras = [1, 2, 3, 4, 5].map((d) => toISODate(addDays(new Date(), -d)));

  const [citas, setCitas] = useState([]);
  const [vencidas, setVencidas] = useState([]);
  const [recs, setRecs] = useState([]);
  const [plantilla, setPlantilla] = useState(PLANTILLA_WHATSAPP_DEFAULT);
  const [telCentro, setTelCentro] = useState("");
  const [cargando, setCargando] = useState(true);
  const [generando, setGenerando] = useState(false);
  const enviarCorreo = enviarRecordatorioCorreo;

  const cargar = async () => {
    const [proximas, atrasadas, recordatorios, config] = await conReintento(async () => {
      const f = await filtroCentro();
      return Promise.all([
        base44.entities.Cita.filter({ ...f, fecha_cita: { $in: [hoy, manana] } }, { sort: "hora_cita", limit: 200 }),
        base44.entities.Cita.filter({ ...f, fecha_cita: { $in: diasAtras } }, { sort: "-fecha_cita", limit: 200 }),
        base44.entities.Recordatorio.filter(f, { sort: "-created_date", limit: 400 }),
        catalogo.configuracion(),
      ]);
    });
    setCitas((proximas?.items || []).filter((c) => c.estado_cita !== "Cancelada"));
    setVencidas((atrasadas?.items || []).filter((c) => c.estado_cita !== "Atendida" && c.estado_cita !== "Cancelada"));
    setRecs(recordatorios?.items || recordatorios || []);
    const cfg = config;
    if (cfg?.plantilla_whatsapp) setPlantilla(cfg.plantilla_whatsapp);
    if (cfg?.telefono) setTelCentro(cfg.telefono);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const recDe = (citaId) => recs.find((r) => r.cita_id === citaId);

  const mensajeDe = (cita) =>
    const notasLimpias =
      cita.notas && !String(cita.notas).includes("enlace web 24/7") ? `Nota: ${cita.notas}.` : "";
    return renderPlantilla(plantilla, {
      PACIENTE: String(cita.paciente_nombre || "").split(" ")[0],
      FECHA: fmtFecha(cita.fecha_cita),
      HORA: cita.hora_cita || "",
      TIPO: cita.tipo_atencion || "Consulta",
      ESPECIALIDAD: cita.especialidad || "",
      MEDICO: cita.medico_nombre || "",
      NOTAS: notasLimpias,
      TEL_DOCTOR: telCentro,
    });

  const asegurarRecordatorio = async (cita) => {
    const existente = recDe(cita.id);
    if (existente) return existente;
    const creado = await base44.entities.Recordatorio.create(
      await conCentro({
        cita_id: cita.id,
        paciente_id: cita.paciente_id,
        paciente_nombre: cita.paciente_nombre,
        telefono: cita.paciente_telefono || "",
        correo: cita.paciente_correo || "",
        medico_nombre: cita.medico_nombre || "",
        especialidad: cita.especialidad || "",
        fecha_cita: cita.fecha_cita,
        hora_cita: cita.hora_cita || "",
        canal: "WhatsApp",
        estado: "Pendiente",
        mensaje: mensajeDe(cita),
        intentos: 0,
      })
    );
    setRecs((r) => [...r, creado]);
    return creado;
  };

  const generar = async () => {
    setGenerando(true);
    const pendientes = citas.filter((c) => !recDe(c.id));
    if (pendientes.length === 0) {
      toast.info("Todas las citas próximas ya tienen su recordatorio.");
      setGenerando(false);
      return;
    }
    const nuevos = await Promise.all(
      pendientes.map(async (cita) => ({
        ...(await conCentro({
          cita_id: cita.id,
          paciente_id: cita.paciente_id,
          paciente_nombre: cita.paciente_nombre,
          telefono: cita.paciente_telefono || "",
          correo: cita.paciente_correo || "",
          medico_nombre: cita.medico_nombre || "",
          especialidad: cita.especialidad || "",
          fecha_cita: cita.fecha_cita,
          hora_cita: cita.hora_cita || "",
          canal: "WhatsApp",
          estado: "Pendiente",
          mensaje: mensajeDe(cita),
          intentos: 0,
        })),
      }))
    );
    const creados = await base44.entities.Recordatorio.bulkCreate(nuevos);
    setRecs((r) => [...r, ...(creados || [])]);
    toast.success(`${nuevos.length} recordatorio(s) preparados para hoy y mañana.`);
    setGenerando(false);
  };

  const accion = async (cita, tipo) => {
    let rec = recDe(cita.id);
    if (!rec && tipo !== "asistio") rec = await asegurarRecordatorio(cita);
    if (tipo === "whatsapp") {
      const link = waLink(cita.paciente_telefono, rec.mensaje || mensajeDe(cita));
      if (!link) {
        toast.error("El paciente no tiene un teléfono válido.");
        return;
      }
      window.open(link, "_blank", "noopener");
      await base44.entities.Recordatorio.update(rec.id, {
        estado: "Enviado",
        canal: "WhatsApp",
        enviado_en: new Date().toISOString(),
        intentos: Number(rec.intentos || 0) + 1,
      });
      await base44.entities.Cita.update(cita.id, { recordatorio_enviado: true });
      setRecs((r) => r.map((x) => (x.id === rec.id ? { ...x, estado: "Enviado", canal: "WhatsApp" } : x)));
      return;
    }
    if (tipo === "correo") {
      const res = await enviarCorreo({ data: { recordatorioId: rec.id } });
      if (!res?.ok) {
        toast.error(res?.error || "No se pudo enviar el correo.");
        return;
      }
      toast.success("Recordatorio enviado por correo.");
      setRecs((r) => r.map((x) => (x.id === rec.id ? { ...x, estado: "Enviado", canal: "Correo" } : x)));
      return;
    }
    if (tipo === "confirmar") {
      await Promise.all([
        base44.entities.Cita.update(cita.id, { estado_cita: "Confirmada" }),
        base44.entities.Recordatorio.update(rec.id, { estado: "Confirmado" }),
      ]);
      setCitas((cs) => cs.map((c) => (c.id === cita.id ? { ...c, estado_cita: "Confirmada" } : c)));
      setRecs((r) => r.map((x) => (x.id === rec.id ? { ...x, estado: "Confirmado" } : x)));
      toast.success("Cita confirmada.");
      return;
    }
    if (tipo === "asistio") {
      await base44.entities.Cita.update(cita.id, { estado_cita: "Atendida" });
      setVencidas((cs) => cs.filter((c) => c.id !== cita.id));
      setCitas((cs) => cs.filter((c) => c.id !== cita.id));
      toast.success("Asistencia registrada.");
      return;
    }
    if (tipo === "no_asistio") {
      await Promise.all([
        base44.entities.Cita.update(cita.id, { estado_cita: "Cancelada" }),
        base44.entities.Recordatorio.update(rec.id, { estado: "No asistió" }),
      ]);
      setVencidas((cs) => cs.filter((c) => c.id !== cita.id));
      setRecs((r) => r.map((x) => (x.id === rec.id ? { ...x, estado: "No asistió" } : x)));
      toast.success("Inasistencia registrada.");
    }
  };

  const grupo = (fecha) => citas.filter((c) => c.fecha_cita === fecha);

  const bloque = (titulo, fecha, icono) => {
    const lista = grupo(fecha);
    return (
      <section className="surface p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold">
            <span className="text-primary">{icono}</span> {titulo}
            <span className="text-[11px] font-normal text-muted-foreground">· {fmtFecha(fecha)}</span>
          </h2>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-bold">{lista.length}</span>
        </div>
        {lista.length === 0 ? (
          <p className="rounded-lg bg-secondary/50 px-3 py-3 text-[11.5px] text-muted-foreground">
            Sin citas para este día.
          </p>
        ) : (
          <div className="space-y-2">
            {lista.map((cita) => (
              <CitaRecordatorio key={cita.id} cita={cita} rec={recDe(cita.id)} onAccion={(t) => accion(cita, t)} />
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div>
      <PageHeader
        eyebrow="Automatización"
        title="Recordatorios y asistencia"
        description="Prepare el recordatorio de cada cita y envíelo por WhatsApp o correo. Aquí también cierra la asistencia del día."
      >
        <Button variant="outline" onClick={cargar} disabled={cargando}>
          <RefreshCw className="h-3.5 w-3.5" /> Actualizar
        </Button>
        <Button onClick={generar} disabled={generando || cargando}>
          <BellRing className="h-3.5 w-3.5" /> {generando ? "Generando…" : "Generar recordatorios"}
        </Button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        {bloque("Citas de hoy", hoy, <AlarmClock className="h-4 w-4" />)}
        {bloque("Citas de mañana", manana, <BellRing className="h-4 w-4" />)}
      </div>

      <section className="surface mt-4 p-4">
        <div className="mb-3 flex items-center gap-2">
          <TriangleAlert className="h-4 w-4 text-destructive" />
          <h2 className="text-[13.5px] font-semibold">Asistencia sin registrar</h2>
          <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-bold text-destructive">
            {vencidas.length}
          </span>
        </div>
        {vencidas.length === 0 ? (
          <p className="rounded-lg bg-secondary/50 px-3 py-3 text-[11.5px] text-muted-foreground">
            Toda la asistencia de los últimos días está al día.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {vencidas.map((cita) => (
              <div key={cita.id}>
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {fmtFecha(cita.fecha_cita)}
                </p>
                <CitaRecordatorio cita={cita} rec={recDe(cita.id)} onAccion={(t) => accion(cita, t)} compacto />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}