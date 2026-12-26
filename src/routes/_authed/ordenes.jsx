import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, FileDown, FileText, Mail, MessageCircle, Printer, Search } from "lucide-react";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import useCentroActivo from "@/hooks/useCentroActivo";
import useMarca from "@/hooks/useMarca";
import { filtroCentro } from "@/lib/centroActual";
import PageHeader from "@/components/PageHeader";
import { Select, TextInput } from "@/components/forms/FormField";
import { DOC_TIPOS, ESTADOS_ORDEN, fmtFecha, parseDocumentos, waLink } from "@/lib/clinica";
import DocumentoLink from "@/components/documentos/DocumentoLink";

export const Route = createFileRoute("/_authed/ordenes")({ component: Ordenes });

const ESTADO_STYLE = {
  Pendiente: "bg-secondary text-foreground/70",
  "En Preparación": "bg-gold-soft text-[hsl(var(--gold))]",
  Parcial: "bg-primary/10 text-primary",
  Entregado: "bg-primary text-primary-foreground",
};

function Ordenes() {
  const { centro } = useCentroActivo();
  const { marca } = useMarca();
  const [ordenes, setOrdenes] = useState([]);
  const [pacientesMap, setPacientesMap] = useState({});
  const [cargando, setCargando] = useState(true);
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");

  const generarPdfOrden = async (o, { imprimir = false } = {}) => {
    const doc = new jsPDF();
    const logo = marca?.logo_url || centro?.logo_url || o.logo_url;
    if (logo) {
      try {
        if (String(logo).startsWith("data:image")) {
          if (doc.GState) {
            doc.saveGraphicsState();
            doc.setGState(new doc.GState({ opacity: 0.08 }));
            doc.addImage(logo, "PNG", 55, 95, 100, 100);
            doc.restoreGraphicsState();
          }
          doc.addImage(logo, "PNG", 168, 10, 26, 20);
        }
      } catch {
        // Ignorar si la imagen no es compatible con jsPDF
      }
    }
    const tituloCentro = centro?.nombre || "MedicApp · Orden Médica";
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(tituloCentro, 14, 18);
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.text(
      [centro?.direccion, centro?.telefono, centro?.correo].filter(Boolean).join(" · ") || "Orden clínica",
      14,
      24
    );
    doc.line(14, 28, 196, 28);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(`Orden ${o.id_consulta || ""} · ${o.especialidad || ""}`, 14, 36);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${fmtFecha(o.fecha_consulta)}   |   Médico: ${o.medico_nombre || "—"}`, 14, 42);
    doc.text(`Paciente: ${o.paciente_nombre || "—"}   |   C.I.: ${o.paciente_cedula || "—"}`, 14, 48);

    let y = 58;
    const bloque = (titulo, contenido) => {
      if (!contenido) return;
      doc.setFont("helvetica", "bold");
      doc.text(titulo, 14, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(String(contenido), 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 5;
    };

    bloque(
      "Diagnóstico:",
      `${o.diagnostico_cie10 ? `${o.diagnostico_cie10} · ` : ""}${o.diagnostico_descripcion || "Sin diagnóstico"}`
    );
    bloque("Tratamiento / Prescripción (Rp.):", o.plan_terapeutico);
    bloque("Indicaciones:", o.indicaciones);
    bloque("Exámenes solicitados:", o.examenes_solicitados);
    if (o.dias_reposo) bloque("Reposo médico:", `${o.dias_reposo} días`);

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://medicapp-353v.vercel.app";
      const qrUrl = `${origin}/verificar/${o.consulta_id || o.id}/recipe`;
      const qrImg = await QRCode.toDataURL(qrUrl, { width: 180, margin: 2, errorCorrectionLevel: "L" });
      doc.addImage(qrImg, "PNG", 162, 248, 32, 32);
      doc.setFontSize(7.5);
      doc.text("Escanear para verificar", 162, 283);
    } catch {
      // Ignorar si falla QR
    }

    doc.line(14, 265, 80, 265);
    doc.setFontSize(9);
    doc.text(o.medico_nombre || "Firma y sello del médico", 14, 270);

    if (imprimir) {
      doc.autoPrint();
      window.open(doc.output("bloburl"), "_blank");
    } else {
      doc.save(`Orden_${o.id_consulta || o.id}.pdf`);
      toast.success("PDF de la orden descargado.");
    }
  };

  const cargar = async () => {
    const f = await filtroCentro();
    const [page, pacs] = await Promise.all([
      base44.entities.Orden.filter(f, { sort: "-fecha_consulta", limit: 200 }),
      catalogo.pacientes(),
    ]);
    setOrdenes(page?.items || []);
    setPacientesMap(Object.fromEntries((pacs || []).map((p) => [p.id, p])));
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtradas = useMemo(() => {
    const texto = q.trim().toLowerCase();
    return ordenes.filter(
      (o) =>
        (!estado || o.estado === estado) &&
        (!texto ||
          [o.paciente_nombre, o.id_consulta, o.diagnostico_cie10, o.diagnostico_descripcion, o.medico_nombre].some((v) =>
            String(v || "").toLowerCase().includes(texto)
          ))
    );
  }, [ordenes, estado, q]);

  const cambiarEstado = async (orden, nuevo) => {
    await base44.entities.Orden.update(orden.id, { estado: nuevo });
    setOrdenes((prev) => prev.map((o) => (o.id === orden.id ? { ...o, estado: nuevo } : o)));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Control de farmacia y órdenes"
        title="Órdenes por consulta"
        description="Un registro consolidado por consulta: prescripción, indicaciones, exámenes y todos los documentos emitidos."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="surface flex min-w-[220px] flex-1 items-center gap-2 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <TextInput
            className="border-0 bg-transparent p-0 shadow-none focus:ring-0"
            placeholder="Paciente, consulta o diagnóstico…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select className="max-w-[190px]" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS_ORDEN.map((e) => <option key={e}>{e}</option>)}
        </Select>
      </div>

      {cargando ? (
        <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />
      ) : filtradas.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <ClipboardList className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin órdenes registradas</p>
          <p className="text-[12px] text-muted-foreground">Cada consulta guardada crea su orden automáticamente.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map((o) => {
            const docs = parseDocumentos(o.documentos);
            const pac = pacientesMap[o.paciente_id] || {};
            const textoOrden = [
              `Hola ${o.paciente_nombre || ""}, le enviamos su orden médica (${o.id_consulta || ""}) de ${o.especialidad || "consulta"}:`,
              o.diagnostico_descripcion ? `Diagnóstico: ${o.diagnostico_descripcion}` : "",
              o.plan_terapeutico ? `Rp.: ${o.plan_terapeutico}` : "",
              o.indicaciones ? `Indicaciones: ${o.indicaciones}` : "",
              o.examenes_solicitados ? `Exámenes: ${o.examenes_solicitados}` : "",
              o.dias_reposo ? `Reposo: ${o.dias_reposo} días` : "",
            ].filter(Boolean).join("\n");
            const wspHref = waLink(pac.telefono, textoOrden) || `https://wa.me/?text=${encodeURIComponent(textoOrden)}`;
            const mailHref = `mailto:${encodeURIComponent(pac.correo || "")}?subject=${encodeURIComponent(`Orden médica ${o.id_consulta || ""} · ${o.paciente_nombre || ""}`)}&body=${encodeURIComponent(textoOrden)}`;
            return (
              <div key={o.id} className="surface p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/consultas/$consultaId"
                        params={{ consultaId: o.consulta_id }}
                        className="font-mono text-[11px] font-semibold text-primary hover:underline"
                      >
                        {o.id_consulta}
                      </Link>
                      <span className="text-[13.5px] font-semibold">{o.paciente_nombre}</span>
                      <span className="text-[11.5px] text-muted-foreground">{o.paciente_cedula}</span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold">{o.especialidad}</span>
                      <span className="text-[11px] text-muted-foreground">{fmtFecha(o.fecha_consulta)}</span>
                    </div>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {o.diagnostico_cie10 ? `${o.diagnostico_cie10} · ` : ""}{o.diagnostico_descripcion || "Sin diagnóstico"}
                    </p>
                    <div className="mt-2 grid gap-2 text-[11.5px] sm:grid-cols-2">
                      {o.plan_terapeutico && (
                        <p className="rounded-lg bg-secondary/50 px-2.5 py-1.5">
                          <span className="font-semibold text-primary">Rp. </span>
                          <span className="whitespace-pre-line">{o.plan_terapeutico}</span>
                        </p>
                      )}
                      {o.indicaciones && (
                        <p className="rounded-lg bg-secondary/50 px-2.5 py-1.5">
                          <span className="font-semibold text-primary">Ind. </span>
                          <span className="whitespace-pre-line">{o.indicaciones}</span>
                        </p>
                      )}
                      {o.examenes_solicitados && (
                        <p className="rounded-lg bg-secondary/50 px-2.5 py-1.5">
                          <span className="font-semibold text-primary">Exámenes: </span>{o.examenes_solicitados}
                        </p>
                      )}
                      {o.dias_reposo ? (
                        <p className="rounded-lg bg-secondary/50 px-2.5 py-1.5">
                          <span className="font-semibold text-primary">Reposo: </span>{o.dias_reposo} días
                        </p>
                      ) : null}
                    </div>
                    {o.paciente_alergias && (
                      <p className="mt-2 text-[11px] font-semibold text-destructive">⚠ Alergias: {o.paciente_alergias}</p>
                    )}
                  </div>

                  <div className="shrink-0 space-y-2 lg:w-[260px]">
                    <Select
                      className={ESTADO_STYLE[o.estado]}
                      value={o.estado}
                      onChange={(e) => cambiarEstado(o, e.target.value)}
                    >
                      {ESTADOS_ORDEN.map((e) => <option key={e}>{e}</option>)}
                    </Select>
                    <div className="space-y-1">
                      {Object.entries(DOC_TIPOS).map(([tipo, meta]) => {
                        const emitido = docs.find((d) => d.tipo === tipo);
                        return (
                          <DocumentoLink
                            key={tipo}
                            consultaId={o.consulta_id}
                            tipo={tipo}
                            className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11.5px] transition-colors hover:bg-secondary"
                          >
                            <FileText className={`h-3 w-3 ${emitido ? "text-primary" : "text-muted-foreground/40"}`} />
                            <span className={emitido ? "font-medium" : "text-muted-foreground"}>{meta.corto}</span>
                            <span className="ml-auto text-[10px] text-muted-foreground">
                              {emitido ? `Ver · ${fmtFecha(emitido.fecha)}` : "Generar y ver"}
                            </span>
                          </DocumentoLink>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => generarPdfOrden(o, { imprimir: false })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold hover:bg-secondary"
                      >
                        <FileDown className="h-3.5 w-3.5 text-primary" /> Descargar PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => generarPdfOrden(o, { imprimir: true })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold hover:bg-secondary"
                      >
                        <Printer className="h-3.5 w-3.5 text-primary" /> Imprimir
                      </button>
                      <a
                        href={wspHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => generarPdfOrden(o, { imprimir: false })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp + PDF
                      </a>
                      <a
                        href={mailHref}
                        onClick={() => generarPdfOrden(o, { imprimir: false })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/20"
                      >
                        <Mail className="h-3.5 w-3.5" /> Correo + PDF
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}