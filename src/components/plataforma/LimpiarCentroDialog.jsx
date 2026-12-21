import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { invalidarCatalogo } from "@/lib/catalogo";
import { registrarAuditoria } from "@/lib/auditoria";
import { Button, Field, TextInput } from "@/components/forms/FormField";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

// Entidades con datos operativos del centro. La configuración y el propio
// centro nunca se tocan: solo se limpian registros de prueba.
const ENTIDADES = [
  ["Pacientes", "Paciente"],
  ["Citas", "Cita"],
  ["Consultas", "Consulta"],
  ["Órdenes", "Orden"],
  ["Tratamientos", "Tratamiento"],
  ["Recordatorios", "Recordatorio"],
  ["Seguimientos", "Seguimiento"],
];

export default function LimpiarCentroDialog({ open, onOpenChange, centro, onDone }) {
  const [conteos, setConteos] = useState({});
  const [texto, setTexto] = useState("");
  const [limpiando, setLimpiando] = useState(false);

  const palabra = centro?.codigo || centro?.nombre || "";

  useEffect(() => {
    if (!open || !centro?.id) return;
    let activo = true;
    Promise.all(ENTIDADES.map(([, entidad]) => base44.entities[entidad].count({ centro_id: centro.id })))
      .then((valores) => {
        if (!activo) return;
        setConteos(Object.fromEntries(ENTIDADES.map(([label], i) => [label, valores[i] || 0])));
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [open, centro]);

  const limpiar = async () => {
    if (texto.trim().toUpperCase() !== String(palabra).toUpperCase()) {
      toast.error("Escriba exactamente el código o nombre del centro para confirmar.");
      return;
    }
    setLimpiando(true);
    try {
      for (const [, entidad] of ENTIDADES) {
        await base44.entities[entidad].deleteMany({ centro_id: centro.id });
      }
      await registrarAuditoria("Centro", "Eliminar", `Datos de prueba eliminados en ${centro.nombre}`, centro.id);
      invalidarCatalogo();
      toast.success(`Datos de prueba de ${centro.nombre} eliminados.`);
      onDone?.();
      onOpenChange(false);
      setTexto("");
    } catch (err) {
      toast.error(err?.message || "No se pudieron limpiar los datos.");
    } finally {
      setLimpiando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" /> Limpiar datos de prueba
          </DialogTitle>
          <DialogDescription>
            Se eliminarán los registros operativos de <strong>{centro?.nombre}</strong>. No afecta a otros centros ni a la
            configuración del módulo. Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>

        <ul className="grid grid-cols-2 gap-1.5 text-[11.5px]">
          {ENTIDADES.map(([label]) => (
            <li key={label} className="flex items-center justify-between rounded-lg bg-secondary/60 px-2.5 py-1.5">
              <span>{label}</span>
              <span className="font-semibold">{conteos[label] ?? "…"}</span>
            </li>
          ))}
        </ul>

        <Field label={`Escriba “${palabra}” para confirmar`}>
          <TextInput value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={palabra} />
        </Field>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="danger" onClick={limpiar} disabled={limpiando}>
            <Trash2 className="h-3.5 w-3.5" /> {limpiando ? "Limpiando…" : "Eliminar datos de prueba"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}