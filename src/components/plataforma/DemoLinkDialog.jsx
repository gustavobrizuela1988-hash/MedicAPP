import { useState } from "react";
import { Check, Copy, Database, ExternalLink, MessageCircle, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cargarEjemploDemo } from "@/lib/demo-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button, Field, TextInput } from "@/components/forms/FormField";
import { waLink } from "@/lib/clinica";

const limpiar = (texto) =>
  String(texto || "demo")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20) || "demo";

const origen = () => {
  if (typeof window === "undefined") return "";
  return window.location.origin;
};

export default function DemoLinkDialog({ centro, onOpenChange, onSaved }) {
  const [codigo, setCodigo] = useState(centro?.demo_codigo || "");
  const [activo, setActivo] = useState(Boolean(centro?.demo_activo));
  const [guardando, setGuardando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [cargandoEjemplo, setCargandoEjemplo] = useState(false);
  const [mensajeEjemplo, setMensajeEjemplo] = useState("");
  const cargarEjemplo = cargarEjemploDemo;

  const enlace = codigo ? `${origen()}/demo/${codigo}` : "";

  const generar = () =>
    setCodigo(`${limpiar(centro?.nombre)}-${Math.random().toString(36).slice(2, 6)}`);

  const guardar = async () => {
    if (!codigo.trim()) {
      setAviso("Genere un código para el enlace de demostración.");
      return;
    }
    setGuardando(true);
    setAviso("");
    try {
      await base44.entities.Centro.update(centro.id, {
        demo_codigo: codigo.trim(),
        demo_activo: activo,
      });
      onSaved?.();
    } catch {
      setAviso("No se pudo guardar el enlace. Intente de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setAviso("Copie el enlace manualmente.");
    }
  };

  const cargarDatosEjemplo = async () => {
    setCargandoEjemplo(true);
    setMensajeEjemplo("");
    try {
      const r = await cargarEjemplo({ data: { centroId: centro.id } });
      setMensajeEjemplo(
        `Listo: ${r.pacientes} pacientes, ${r.citas} citas y ${r.consultas} consultas de ejemplo.`
      );
      setConfirmar(false);
    } catch {
      setMensajeEjemplo("No se pudieron cargar los datos de ejemplo.");
    } finally {
      setCargandoEjemplo(false);
    }
  };

  const compartir = () => {
    const tel = String(centro?.telefono || "").replace(/[^\d]/g, "");
    const texto = `Hola${
      centro?.contacto_nombre ? ` ${centro.contacto_nombre}` : ""
    }, este es el acceso de demostración al CRM de ${centro?.nombre}: ${enlace}`;
    window.open(
      tel ? waLink(tel, texto) : `https://wa.me/?text=${encodeURIComponent(texto)}`,
      "_blank"
    );
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Enlace de demostración</DialogTitle>
          <DialogDescription>
            Comparta una vista de solo lectura del CRM con los datos de {centro?.nombre}. El cliente
            abre el enlace sin crear cuenta y no puede modificar nada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Field label="Código del enlace" hint="Use algo corto y reconocible, por ejemplo el nombre del centro.">
            <div className="flex gap-2">
              <TextInput
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="clinica-la-costa"
              />
              <Button type="button" variant="outline" onClick={generar}>
                <Sparkles className="h-3.5 w-3.5" /> Generar
              </Button>
            </div>
          </Field>

          {enlace && (
            <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Enlace para enviar
              </p>
              <p className="mt-0.5 break-all font-mono text-[11.5px] text-foreground">{enlace}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
            <div>
              <p className="text-[12.5px] font-semibold">Demostración activa</p>
              <p className="text-[11px] text-muted-foreground">
                Si la desactiva, el enlace deja de mostrar información.
              </p>
            </div>
            <Switch checked={activo} onCheckedChange={setActivo} />
          </div>

          <div className="rounded-xl border border-dashed border-border p-3">
            <p className="text-[12.5px] font-semibold">Contenido de la demostración</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              Agregue pacientes, citas, consultas y presupuestos de ejemplo a este centro para que el
              cliente vea el CRM funcionando con datos.
            </p>
            {confirmar ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={cargarDatosEjemplo} disabled={cargandoEjemplo}>
                  {cargandoEjemplo ? "Cargando…" : "Sí, cargar datos"}
                </Button>
                <Button variant="outline" onClick={() => setConfirmar(false)}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button variant="outline" className="mt-2" onClick={() => setConfirmar(true)}>
                <Database className="h-3.5 w-3.5" /> Cargar datos de ejemplo
              </Button>
            )}
            {mensajeEjemplo && (
              <p className="mt-2 text-[11.5px] font-medium text-primary">{mensajeEjemplo}</p>
            )}
          </div>

          {aviso && <p className="text-[11.5px] font-medium text-destructive">{aviso}</p>}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar enlace"}
          </Button>
        </DialogFooter>

        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Button variant="outline" onClick={copiar} disabled={!enlace}>
            {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiado ? "Copiado" : "Copiar enlace"}
          </Button>
          <Button variant="outline" onClick={compartir} disabled={!enlace}>
            <MessageCircle className="h-3.5 w-3.5" /> Enviar por WhatsApp
          </Button>
          <a
            href={enlace || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-primary hover:bg-primary/10"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Abrir demo
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}