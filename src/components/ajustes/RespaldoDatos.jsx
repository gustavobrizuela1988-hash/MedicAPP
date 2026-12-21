import { useEffect, useState } from "react";
import { Download, FileJson, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/forms/FormField";
import { registrarAuditoria } from "@/lib/auditoria";
import {
  COLUMNAS_CITAS, COLUMNAS_PACIENTES, COLUMNAS_TRATAMIENTOS, descargarCSV, descargarJSON,
} from "@/lib/exportar";
import { fmtFecha } from "@/lib/clinica";

const ACCION_CLS = {
  Crear: "bg-emerald-500/12 text-emerald-700",
  Editar: "bg-sky-500/12 text-sky-700",
  Eliminar: "bg-destructive/10 text-destructive",
  Exportar: "bg-muted text-muted-foreground",
};

export default function RespaldoDatos() {
  const [movimientos, setMovimientos] = useState([]);
  const [ocupado, setOcupado] = useState("");

  const cargarAuditoria = () => {
    base44.entities.Auditoria.list("-created_date", 15)
      .then((page) => setMovimientos(page?.items || page || []))
      .catch(() => setMovimientos([]));
  };

  useEffect(() => {
    cargarAuditoria();
  }, []);

  const exportar = async (etiqueta, entidad, columnas, orden) => {
    setOcupado(etiqueta);
    try {
      const page = await base44.entities[entidad].list({ sort: orden, limit: 500 });
      const filas = page?.items || [];
      if (!filas.length) {
        toast.info("No hay registros para exportar todavía.");
        return;
      }
      descargarCSV(entidad.toLowerCase(), filas, columnas);
      await registrarAuditoria(entidad, "Exportar", `${filas.length} registros exportados en CSV`);
      cargarAuditoria();
      toast.success(`${filas.length} registro(s) exportados.`);
    } catch (err) {
      toast.error(err?.message || "No se pudo exportar.");
    } finally {
      setOcupado("");
    }
  };

  const exportarTodo = async () => {
    setOcupado("json");
    try {
      const [pacientes, citas, consultas, tratamientos, ordenes] = await Promise.all([
        base44.entities.Paciente.list({ limit: 500 }),
        base44.entities.Cita.list({ limit: 500 }),
        base44.entities.Consulta.list({ limit: 500 }),
        base44.entities.Tratamiento.list({ limit: 500 }),
        base44.entities.Orden.list({ limit: 500 }),
      ]);
      descargarJSON("respaldo-clinico", {
        exportado_en: new Date().toISOString(),
        pacientes: pacientes?.items || [],
        citas: citas?.items || [],
        consultas: consultas?.items || [],
        tratamientos: tratamientos?.items || [],
        ordenes: ordenes?.items || [],
      });
      await registrarAuditoria("Respaldo", "Exportar", "Respaldo completo en JSON");
      cargarAuditoria();
      toast.success("Respaldo completo descargado.");
    } catch (err) {
      toast.error(err?.message || "No se pudo generar el respaldo.");
    } finally {
      setOcupado("");
    }
  };

  return (
    <section className="surface p-5">
      <h2 className="mb-1 flex items-center gap-2 text-[14px] font-semibold">
        <ShieldCheck className="h-4 w-4 text-primary" /> Respaldo, exportación y auditoría
      </h2>
      <p className="mb-3 text-[11.5px] text-muted-foreground">
        Descargue los directorios en CSV (Excel) o un respaldo completo en JSON. Cada movimiento queda registrado.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={!!ocupado} onClick={() => exportar("Pacientes", "Paciente", COLUMNAS_PACIENTES, "nombre_completo")}>
          <Download className="h-3.5 w-3.5" /> Pacientes (CSV)
        </Button>
        <Button variant="outline" disabled={!!ocupado} onClick={() => exportar("Citas", "Cita", COLUMNAS_CITAS, "-fecha_cita")}>
          <Download className="h-3.5 w-3.5" /> Citas (CSV)
        </Button>
        <Button variant="outline" disabled={!!ocupado} onClick={() => exportar("Presupuestos", "Tratamiento", COLUMNAS_TRATAMIENTOS, "-created_date")}>
          <Download className="h-3.5 w-3.5" /> Presupuestos (CSV)
        </Button>
        <Button disabled={!!ocupado} onClick={exportarTodo}>
          <FileJson className="h-3.5 w-3.5" /> Respaldo completo (JSON)
        </Button>
      </div>

      <div className="mt-4">
        <p className="field-label mb-2">Últimos movimientos</p>
        {movimientos.length === 0 ? (
          <p className="rounded-lg bg-secondary/50 px-3 py-3 text-[11.5px] text-muted-foreground">
            Todavía no hay movimientos registrados.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {movimientos.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-2 py-1.5">
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-medium">
                    {m.usuario_nombre || "Usuario"} · {m.entidad}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">{m.detalle}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-bold ${ACCION_CLS[m.accion] || ACCION_CLS.Exportar}`}>
                    {m.accion}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    {fmtFecha(String(m.created_date || "").slice(0, 10))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}