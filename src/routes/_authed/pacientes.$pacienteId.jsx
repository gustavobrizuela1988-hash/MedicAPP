import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Plus, FileText, Receipt, CalendarDays, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarPacienteCompleto } from "@/lib/eliminacion";
import { base44 } from "@/api/base44Client";
import AlergiaBanner from "@/components/AlergiaBanner";
import PacienteForm from "@/components/pacientes/PacienteForm";
import SignosVitalesChart from "@/components/pacientes/SignosVitalesChart";
import { Button, SectionTitle } from "@/components/forms/FormField";
import { DOC_TIPOS, edadDetalle, fmtFecha, money, parseDocumentos } from "@/lib/clinica";
import DocumentoLink from "@/components/documentos/DocumentoLink";

const ETAPA_STYLE = {
  Cotizado: "bg-secondary text-foreground/70",
  "En Evaluación": "bg-gold-soft text-[hsl(var(--gold))]",
  Aprobado: "bg-primary/10 text-primary",
  "En Ejecución": "bg-[hsl(var(--gold))]/15 text-[hsl(var(--gold))]",
  Finalizado: "bg-primary text-primary-foreground",
  Rechazado: "bg-destructive/10 text-destructive",
};

export const Route = createFileRoute("/_authed/pacientes/$pacienteId")({ component: FichaPaciente });

function FichaPaciente() {
  const { pacienteId } = Route.useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState(null);
  const [consultas, setConsultas] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [tratamientos, setTratamientos] = useState([]);
  const [citas, setCitas] = useState([]);
  const [editOpen, setEditOpen] = useState(false);

  const cargar = async () => {
    const [p, c, o, t, ci] = await Promise.all([
      base44.entities.Paciente.get(pacienteId),
      base44.entities.Consulta.filter({ paciente_id: pacienteId }, { sort: "-fecha_consulta", limit: 100 }),
      base44.entities.Orden.filter({ paciente_id: pacienteId }, { sort: "-fecha_consulta", limit: 100 }),
      base44.entities.Tratamiento.filter({ paciente_id: pacienteId }, { sort: "-created_date", limit: 100 }),
      base44.entities.Cita.filter({ paciente_id: pacienteId }, { sort: "-fecha_cita", limit: 50 }),
    ]);
    setPaciente(p);
    setConsultas(c?.items || []);
    setOrdenes(o?.items || []);
    setTratamientos(t?.items || []);
    setCitas(ci?.items || []);
  };

  useEffect(() => {
    cargar();
  }, [pacienteId]);

  if (!paciente) {
    return <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />;
  }

  const edad = edadDetalle(paciente.fecha_nacimiento);
  const vitales = [...consultas]
    .filter((c) => c.peso_kg || c.imc)
    .reverse()
    .map((c) => ({ fecha: fmtFecha(c.fecha_consulta).slice(0, 5), peso: c.peso_kg || null, imc: c.imc || null }));
  const documentos = ordenes.flatMap((o) =>
    parseDocumentos(o.documentos).map((d) => ({ ...d, consultaId: o.consulta_id, idConsulta: o.id_consulta }))
  );

  return (
    <div>
      <Link to="/pacientes" className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Directorio de pacientes
      </Link>

      <div className="surface mb-4 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow mb-1">Historial clínico integral · {paciente.codigo}</p>
            <h1 className="text-2xl font-semibold leading-tight">{paciente.nombre_completo}</h1>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {paciente.cedula} · {edad.texto} · {paciente.sexo}
              {paciente.grupo_sanguineo ? ` · ${paciente.grupo_sanguineo}` : ""}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {paciente.telefono || "Sin teléfono"} {paciente.correo ? `· ${paciente.correo}` : ""}
            </p>
            {paciente.representante_responsable && (
              <p className="mt-1 text-[12px] text-muted-foreground">Representante: {paciente.representante_responsable}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5" /> Editar</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!window.confirm(`¿Eliminar a "${paciente.nombre_completo}" y TODO su historial clínico?`)) return;
                await eliminarPacienteCompleto(paciente);
                toast.success("Paciente e historial eliminados.");
                navigate({ to: "/pacientes" });
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Eliminar
            </Button>
            <Link
              to="/consultas/nueva"
              search={{ paciente: paciente.id }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[12.5px] font-semibold text-primary-foreground shadow-sm hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva consulta
            </Link>
          </div>
        </div>
        <AlergiaBanner alergias={paciente.alergias_criticas} className="mt-4" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="surface p-5">
            <SectionTitle action={<span className="text-[11px] text-muted-foreground">{consultas.length} consultas</span>}>
              Línea de tiempo de consultas
            </SectionTitle>
            {consultas.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-muted-foreground">Aún no hay consultas registradas.</p>
            ) : (
              <ol className="relative space-y-3 border-l border-border pl-4">
                {consultas.map((c) => (
                  <li key={c.id} className="relative">
                    <span className="absolute -left-[21px] top-2 h-2 w-2 rounded-full bg-[hsl(var(--gold))] ring-4 ring-card" />
                    <Link
                      to="/consultas/$consultaId"
                      params={{ consultaId: c.id }}
                      className="block rounded-xl border border-transparent px-2 py-1.5 transition-colors hover:border-border hover:bg-secondary/40"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] font-semibold text-primary">{c.id_consulta}</span>
                        <span className="text-[11.5px] text-muted-foreground">{fmtFecha(c.fecha_consulta)}</span>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                          {c.especialidad}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] font-semibold">
                        {c.diagnostico_cie10 ? `${c.diagnostico_cie10} · ` : ""}
                        {c.diagnostico_descripcion || c.motivo_consulta || "Consulta"}
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">{c.medico_nombre}</p>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="surface p-5">
            <SectionTitle>Evolución de signos vitales e IMC</SectionTitle>
            <SignosVitalesChart data={vitales} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface p-5">
            <SectionTitle>Documentos emitidos</SectionTitle>
            {documentos.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-muted-foreground">Sin documentos.</p>
            ) : (
              <ul className="space-y-2">
                {documentos.map((d, i) => (
                  <li key={`${d.consultaId}-${d.tipo}-${i}`}>
                    <DocumentoLink
                      consultaId={d.consultaId}
                      tipo={d.tipo}
                      className="flex w-full items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-left text-[12px] font-medium transition-colors hover:bg-secondary"
                    >
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      <span className="min-w-0 flex-1 truncate">{DOC_TIPOS[d.tipo]?.label}</span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{d.idConsulta}</span>
                    </DocumentoLink>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface p-5">
            <SectionTitle>Presupuestos y tratamientos</SectionTitle>
            {tratamientos.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-muted-foreground">Sin tratamientos.</p>
            ) : (
              <ul className="space-y-2.5">
                {tratamientos.map((t) => (
                  <li key={t.id} className="rounded-lg border border-border p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-semibold leading-snug">{t.descripcion_tratamiento}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${ETAPA_STYLE[t.etapa]}`}>
                        {t.etapa}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted-foreground">
                      <Receipt className="h-3 w-3" /> ${money(t.monto_total)} · abonado ${money(t.monto_abonado)} · saldo $
                      {money((t.monto_total || 0) - (t.monto_abonado || 0))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface p-5">
            <SectionTitle>Citas</SectionTitle>
            {citas.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-muted-foreground">Sin citas agendadas.</p>
            ) : (
              <ul className="space-y-2">
                {citas.slice(0, 5).map((c) => (
                  <li key={c.id} className="flex items-center gap-2 text-[12px]">
                    <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">{fmtFecha(c.fecha_cita)}</span>
                    <span className="text-muted-foreground">{c.hora_cita}</span>
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold">{c.estado_cita}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <PacienteForm open={editOpen} onOpenChange={setEditOpen} paciente={paciente} onSaved={cargar} />
    </div>
  );
}