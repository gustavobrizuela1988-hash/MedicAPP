import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, FileDown, FileText, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { jsPDF } from "jspdf";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button, TextInput } from "@/components/forms/FormField";
import { fmtFecha } from "@/lib/clinica";

export const Route = createFileRoute("/portal")({
  ssr: false,
  component: PortalPaciente,
});

function PortalPaciente() {
  const [cedula, setCedula] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [paciente, setPaciente] = useState(null);
  const [citas, setCitas] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [noEncontrado, setNoEncontrado] = useState(false);

  const buscar = async (e) => {
    e.preventDefault();
    const ci = cedula.trim();
    if (!ci) return;
    setBuscando(true);
    setNoEncontrado(false);
    try {
      const pacPage = await base44.entities.Paciente.filter({ cedula: ci }, { limit: 1 });
      const pac = (pacPage?.items || [])[0];
      if (!pac) {
        setPaciente(null);
        setNoEncontrado(true);
        return;
      }
      setPaciente(pac);
      const [cPage, oPage, coPage] = await Promise.all([
        base44.entities.Cita.filter({ paciente_id: pac.id }, { sort: "-fecha_cita", limit: 20 }),
        base44.entities.Orden.filter({ paciente_id: pac.id }, { sort: "-fecha_consulta", limit: 20 }),
        base44.entities.Consulta.filter({ paciente_id: pac.id }, { sort: "-fecha_consulta", limit: 20 }),
      ]);
      setCitas(cPage?.items || []);
      setOrdenes(oPage?.items || []);
      setConsultas(coPage?.items || []);
    } finally {
      setBuscando(false);
    }
  };

  const descargarOrdenPdf = (o) => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`MedicApp · Orden Médica ${o.id_consulta || ""}`, 14, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Paciente: ${paciente?.nombre_completo || ""} · C.I.: ${paciente?.cedula || ""}`, 14, 30);
    doc.text(`Fecha: ${fmtFecha(o.fecha_consulta)} · Médico: ${o.medico_nombre || ""}`, 14, 36);
    let y = 48;
    const add = (t, v) => {
      if (!v) return;
      doc.setFont("helvetica", "bold");
      doc.text(t, 14, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(String(v), 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 5;
    };
    add("Diagnóstico:", o.diagnostico_descripcion);
    add("Tratamiento (Rp.):", o.plan_terapeutico);
    add("Indicaciones:", o.indicaciones);
    add("Exámenes:", o.examenes_solicitados);
    doc.save(`Orden_${o.id_consulta || o.id}.pdf`);
    toast.success("Orden descargada en PDF.");
  };

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Portal del Paciente · MedicApp
          </span>
          <h1 className="mt-2 font-heading text-2xl font-semibold">Consulta tus citas, récipes e informes</h1>
          <p className="text-[12.5px] text-muted-foreground">Ingresa tu número de cédula exactamente como fue registrado en el consultorio.</p>
        </div>

        <form onSubmit={buscar} className="surface flex gap-2 p-3">
          <TextInput
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            placeholder="Ej: V-18456321"
            required
          />
          <Button type="submit" disabled={buscando}>
            <Search className="h-4 w-4" /> {buscando ? "Buscando…" : "Consultar"}
          </Button>
        </form>

        {noEncontrado && (
          <div className="surface p-6 text-center text-[13px] text-muted-foreground">
            No encontramos un expediente con la cédula <strong>{cedula}</strong>. Verifica el formato (ej. <code>V-18456321</code>).
          </div>
        )}

        {paciente && (
          <div className="space-y-4">
            <div className="surface p-5">
              <p className="eyebrow">Expediente del paciente</p>
              <h2 className="mt-1 text-lg font-semibold">{paciente.nombre_completo}</h2>
              <p className="text-[12px] text-muted-foreground">C.I.: {paciente.cedula} · Teléfono: {paciente.telefono || "—"}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="surface p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[13.5px] font-semibold">
                  <CalendarDays className="h-4 w-4 text-primary" /> Mis Citas ({citas.length})
                </h3>
                {citas.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">Sin citas registradas.</p>
                ) : (
                  <ul className="divide-y divide-border/70 text-[12px]">
                    {citas.map((c) => (
                      <li key={c.id} className="py-2">
                        <p className="font-semibold">{fmtFecha(c.fecha_cita)} · {c.hora_cita}</p>
                        <p className="text-muted-foreground">{c.especialidad} · {c.medico_nombre} ({c.estado_cita})</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="surface p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[13.5px] font-semibold">
                  <FileText className="h-4 w-4 text-primary" /> Récipes y Órdenes ({ordenes.length})
                </h3>
                {ordenes.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">Sin órdenes emitidas.</p>
                ) : (
                  <ul className="divide-y divide-border/70 text-[12px]">
                    {ordenes.map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{o.id_consulta} · {o.especialidad}</p>
                          <p className="truncate text-muted-foreground">{fmtFecha(o.fecha_consulta)}</p>
                        </div>
                        <button
                          onClick={() => descargarOrdenPdf(o)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                        >
                          <FileDown className="h-3.5 w-3.5" /> PDF
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="surface p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-[13.5px] font-semibold">
                <Stethoscope className="h-4 w-4 text-primary" /> Historial de Consultas ({consultas.length})
              </h3>
              {consultas.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">Sin consultas registradas.</p>
              ) : (
                <ul className="divide-y divide-border/70 text-[12px]">
                  {consultas.map((co) => (
                    <li key={co.id} className="py-2">
                      <p className="font-semibold">{fmtFecha(co.fecha_consulta)} · {co.especialidad} ({co.medico_nombre})</p>
                      <p className="text-muted-foreground">{co.diagnostico_descripcion || co.motivo_consulta}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
