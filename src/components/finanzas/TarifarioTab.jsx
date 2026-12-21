import { useEffect, useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { conCentro, filtroCentro } from "@/lib/centroActual";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { money } from "@/lib/clinica";

const AREAS = ["General", "Pediatría", "Vacunación", "Ginecología", "Cardiología", "Dermatología", "Odontología", "Laboratorio"];
const VACIO = { nombre: "", area: "General", costo_interno: "0", precio: "0", notas: "" };

export default function TarifarioTab() {
  const [tarifas, setTarifas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [open, setOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(VACIO);

  const cargar = async () => {
    setCargando(true);
    const f = await filtroCentro();
    const page = await base44.entities.Tarifa.filter(f, { sort: "nombre", limit: 200 });
    setTarifas(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    const payload = {
      nombre: form.nombre.trim(),
      area: form.area,
      costo_interno: Number(form.costo_interno) || 0,
      precio: Number(form.precio) || 0,
      notas: form.notas.trim(),
    };
    if (editando?.id) {
      await base44.entities.Tarifa.update(editando.id, payload);
      toast.success("Precio actualizado.");
    } else {
      await base44.entities.Tarifa.create(await conCentro(payload));
      toast.success("Tratamiento agregado al tarifario.");
    }
    setOpen(false);
    cargar();
  };

  const eliminar = async (t) => {
    if (!window.confirm(`¿Eliminar "${t.nombre}" del tarifario?`)) return;
    await base44.entities.Tarifa.delete(t.id);
    cargar();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] text-muted-foreground">
          Define y edita los precios de consultas, procedimientos, vacunas y tratamientos por especialidad.
        </p>
        <Button onClick={() => { setEditando(null); setForm(VACIO); setOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nuevo precio / tratamiento
        </Button>
      </div>

      {cargando ? (
        <div className="h-32 animate-pulse rounded-2xl bg-secondary/60" />
      ) : tarifas.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <Tag className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin precios configurados</p>
          <p className="text-[12px] text-muted-foreground">Agregue consultas, vacunas o tratamientos con su costo interno y precio al público.</p>
        </div>
      ) : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-2.5">Servicio / Tratamiento</th>
                <th className="px-4 py-2.5">Área</th>
                <th className="px-4 py-2.5">Costo interno</th>
                <th className="px-4 py-2.5">Precio público</th>
                <th className="px-4 py-2.5">Margen</th>
                <th className="px-4 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {tarifas.map((t) => {
                const margen = Number(t.precio || 0) - Number(t.costo_interno || 0);
                return (
                  <tr key={t.id}>
                    <td className="px-4 py-3">
                      <p className="text-[13px] font-semibold">{t.nombre}</p>
                      {t.notas && <p className="text-[11px] text-muted-foreground">{t.notas}</p>}
                    </td>
                    <td className="px-4 py-3 text-[12px]">{t.area}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">${money(t.costo_interno)}</td>
                    <td className="px-4 py-3 text-[13px] font-semibold text-primary">${money(t.precio)}</td>
                    <td className="px-4 py-3 text-[12px] font-semibold text-emerald-700">${money(margen)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditando(t);
                          setForm({
                            nombre: t.nombre || "",
                            area: t.area || "General",
                            costo_interno: String(t.costo_interno ?? 0),
                            precio: String(t.precio ?? 0),
                            notas: t.notas || "",
                          });
                          setOpen(true);
                        }}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => eliminar(t)} className="rounded-md p-1.5 text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar precio" : "Nuevo servicio / tratamiento"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre del servicio / tratamiento" className="sm:col-span-2">
              <TextInput value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Consulta Pediátrica / Limpieza dental" required />
            </Field>
            <Field label="Área / Especialidad" className="sm:col-span-2">
              <Select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>
                {AREAS.map((a) => <option key={a}>{a}</option>)}
              </Select>
            </Field>
            <Field label="Costo interno (USD)">
              <TextInput type="number" step="any" min="0" value={form.costo_interno} onChange={(e) => setForm({ ...form, costo_interno: e.target.value })} />
            </Field>
            <Field label="Precio editable (USD)">
              <TextInput type="number" step="any" min="0" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} />
            </Field>
            <Field label="Notas (opcional)" className="sm:col-span-2">
              <TextInput value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
