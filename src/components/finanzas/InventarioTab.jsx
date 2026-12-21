import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, PackagePlus, Pencil, Plus, Syringe, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { conCentro, filtroCentro } from "@/lib/centroActual";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { money, toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

const TIPOS_INSUMO = ["Vacuna", "Medicina", "Descartable", "Insumo clínico", "Reactivo"];
const AREAS_INSUMO = ["Pediatría", "Vacunación", "Medicina General", "Enfermería", "Ginecología", "Odontología", "Laboratorio", "General"];

const VACIO = {
  nombre: "",
  tipo: "Vacuna",
  area: "Pediatría",
  lote: "",
  fecha_vencimiento: "",
  stock: "0",
  stock_minimo: "5",
  costo_unitario: "0",
  precio_venta: "0",
  proveedor: "",
};

export default function InventarioTab({ onMovimientoCreado }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroArea, setFiltroArea] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    const f = await filtroCentro();
    const page = await base44.entities.Inventario.filter(f, { sort: "nombre", limit: 300 });
    setItems(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const abrirNuevo = () => {
    setEditando(null);
    setForm(VACIO);
    setOpen(true);
  };

  const abrirEditar = (item) => {
    setEditando(item);
    setForm({
      nombre: item.nombre || "",
      tipo: item.tipo || "Vacuna",
      area: item.area || "Pediatría",
      lote: item.lote || "",
      fecha_vencimiento: item.fecha_vencimiento || "",
      stock: String(item.stock ?? 0),
      stock_minimo: String(item.stock_minimo ?? 5),
      costo_unitario: String(item.costo_unitario ?? 0),
      precio_venta: String(item.precio_venta ?? 0),
      proveedor: item.proveedor || "",
    });
    setOpen(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.error("El nombre del producto o vacuna es obligatorio.");
      return;
    }
    setGuardando(true);
    try {
      const payload = {
        nombre: form.nombre.trim(),
        tipo: form.tipo,
        area: form.area,
        lote: form.lote.trim(),
        fecha_vencimiento: form.fecha_vencimiento,
        stock: Number(form.stock) || 0,
        stock_minimo: Number(form.stock_minimo) || 0,
        costo_unitario: Number(form.costo_unitario) || 0,
        precio_venta: Number(form.precio_venta) || 0,
        proveedor: form.proveedor.trim(),
      };
      if (editando?.id) {
        await base44.entities.Inventario.update(editando.id, payload);
        toast.success("Producto actualizado.");
      } else {
        await base44.entities.Inventario.create(await conCentro(payload));
        toast.success("Producto agregado al inventario.");
      }
      setOpen(false);
      cargar();
    } finally {
      setGuardando(false);
    }
  };

  const registrarUso = async (item) => {
    const actual = Number(item.stock || 0);
    if (actual <= 0) {
      toast.error("Sin stock disponible para descontar.");
      return;
    }
    const paciente = window.prompt(`Registrar aplicación / uso de "${item.nombre}".\nPaciente (opcional):`, "");
    if (paciente === null) return;

    await base44.entities.Inventario.update(item.id, { stock: actual - 1 });
    if (Number(item.precio_venta) > 0) {
      await base44.entities.Movimiento.create(
        await conCentro({
          fecha: toISODate(new Date()),
          tipo: "Ingreso",
          categoria: item.tipo === "Vacuna" ? "Vacunación" : "Medicamentos",
          area: item.area || "General",
          concepto: `Aplicación/Uso: ${item.nombre}${item.lote ? ` (Lote ${item.lote})` : ""}`,
          cantidad: 1,
          precio_unitario: Number(item.precio_venta),
          monto: Number(item.precio_venta),
          metodo_pago: "Efectivo",
          paciente_nombre: paciente.trim(),
          lote: item.lote || "",
        })
      );
      onMovimientoCreado?.();
    }
    toast.success(`Descontado 1 de ${item.nombre}.${Number(item.precio_venta) > 0 ? " Ingreso registrado." : ""}`);
    cargar();
  };

  const eliminar = async (item) => {
    if (!window.confirm(`¿Eliminar "${item.nombre}" del inventario?`)) return;
    await base44.entities.Inventario.delete(item.id);
    toast.success("Producto eliminado.");
    cargar();
  };

  const hoy = toISODate(new Date());
  const en30Dias = toISODate(new Date(Date.now() + 30 * 86400000));

  const filtrados = useMemo(() => {
    const txt = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!filtroTipo || i.tipo === filtroTipo) &&
        (!filtroArea || i.area === filtroArea) &&
        (!txt || [i.nombre, i.lote, i.proveedor].some((v) => String(v || "").toLowerCase().includes(txt)))
    );
  }, [items, filtroTipo, filtroArea, q]);

  const valorCosto = items.reduce((acc, i) => acc + (Number(i.stock || 0) * Number(i.costo_unitario || 0)), 0);
  const stockBajo = items.filter((i) => Number(i.stock || 0) <= Number(i.stock_minimo || 0)).length;
  const porVencer = items.filter((i) => i.fecha_vencimiento && i.fecha_vencimiento <= en30Dias).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="surface p-4">
          <p className="field-label">Valor en inventario (costo)</p>
          <p className="mt-1 font-heading text-2xl font-semibold text-primary">${money(valorCosto)}</p>
        </div>
        <div className="surface p-4">
          <p className="field-label">Alertas de stock bajo</p>
          <p className={cn("mt-1 font-heading text-2xl font-semibold", stockBajo > 0 ? "text-amber-600" : "text-foreground")}>{stockBajo}</p>
        </div>
        <div className="surface p-4">
          <p className="field-label">Vencidos o por vencer (30d)</p>
          <p className={cn("mt-1 font-heading text-2xl font-semibold", porVencer > 0 ? "text-destructive" : "text-foreground")}>{porVencer}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TextInput
          className="min-w-[200px] flex-1"
          placeholder="Buscar vacuna, medicina, descartable o lote…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select className="w-[150px]" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {TIPOS_INSUMO.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select className="w-[160px]" value={filtroArea} onChange={(e) => setFiltroArea(e.target.value)}>
          <option value="">Todas las áreas</option>
          {AREAS_INSUMO.map((a) => <option key={a}>{a}</option>)}
        </Select>
        <Button onClick={abrirNuevo}>
          <Plus className="h-3.5 w-3.5" /> Agregar insumo / vacuna
        </Button>
      </div>

      {cargando ? (
        <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />
      ) : filtrados.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <PackagePlus className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Inventario vacío</p>
          <p className="text-[12px] text-muted-foreground">Agregue vacunas, medicinas o descartables con su lote, vencimiento y costo.</p>
        </div>
      ) : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-2.5">Producto</th>
                <th className="px-4 py-2.5">Tipo / Área</th>
                <th className="px-4 py-2.5">Lote / Vence</th>
                <th className="px-4 py-2.5">Stock</th>
                <th className="px-4 py-2.5">Costo / Venta</th>
                <th className="px-4 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtrados.map((i) => {
                const bajo = Number(i.stock || 0) <= Number(i.stock_minimo || 0);
                const vencido = i.fecha_vencimiento && i.fecha_vencimiento < hoy;
                const pronto = i.fecha_vencimiento && !vencido && i.fecha_vencimiento <= en30Dias;
                return (
                  <tr key={i.id}>
                    <td className="px-4 py-3">
                      <p className="text-[13px] font-semibold">{i.nombre}</p>
                      {i.proveedor && <p className="text-[11px] text-muted-foreground">{i.proveedor}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-semibold">{i.tipo}</span>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{i.area}</p>
                    </td>
                    <td className="px-4 py-3 text-[11.5px]">
                      <p className="font-mono">{i.lote || "—"}</p>
                      {i.fecha_vencimiento && (
                        <p className={cn("inline-flex items-center gap-1 text-[11px]", vencido ? "font-semibold text-destructive" : pronto ? "font-semibold text-amber-600" : "text-muted-foreground")}>
                          {(vencido || pronto) && <AlertTriangle className="h-3 w-3" />}
                          {vencido ? `Vencido (${i.fecha_vencimiento})` : i.fecha_vencimiento}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("font-heading text-[14px] font-semibold", bajo ? "text-destructive" : "text-foreground")}>
                        {i.stock}
                      </span>
                      <span className="text-[11px] text-muted-foreground"> (mín. {i.stock_minimo ?? 0})</span>
                    </td>
                    <td className="px-4 py-3 text-[12px]">
                      <p className="text-muted-foreground">Costo: ${money(i.costo_unitario)}</p>
                      <p className="font-semibold text-primary">Venta: ${money(i.precio_venta)}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => registrarUso(i)}
                          className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                          title="Descontar 1 y registrar ingreso"
                        >
                          <Syringe className="h-3.5 w-3.5" /> Usar / Colocar
                        </button>
                        <button onClick={() => abrirEditar(i)} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => eliminar(i)} className="rounded-md p-1.5 text-destructive hover:bg-destructive/10">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar producto" : "Nuevo insumo / vacuna"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre del producto / vacuna" className="sm:col-span-2">
              <TextInput value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Vacuna Pentavalente / Jeringa 3ml" required />
            </Field>
            <Field label="Tipo">
              <Select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                {TIPOS_INSUMO.map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Área / Especialidad">
              <Select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>
                {AREAS_INSUMO.map((a) => <option key={a}>{a}</option>)}
              </Select>
            </Field>
            <Field label="Lote">
              <TextInput value={form.lote} onChange={(e) => setForm({ ...form, lote: e.target.value })} placeholder="LOTE-001" />
            </Field>
            <Field label="Fecha de vencimiento">
              <TextInput type="date" value={form.fecha_vencimiento} onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })} />
            </Field>
            <Field label="Stock actual">
              <TextInput type="number" step="any" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </Field>
            <Field label="Stock mínimo (alerta)">
              <TextInput type="number" step="any" min="0" value={form.stock_minimo} onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })} />
            </Field>
            <Field label="Costo unitario (USD)">
              <TextInput type="number" step="any" min="0" value={form.costo_unitario} onChange={(e) => setForm({ ...form, costo_unitario: e.target.value })} />
            </Field>
            <Field label="Precio al paciente (USD)">
              <TextInput type="number" step="any" min="0" value={form.precio_venta} onChange={(e) => setForm({ ...form, precio_venta: e.target.value })} />
            </Field>
            <Field label="Proveedor (opcional)" className="sm:col-span-2">
              <TextInput value={form.proveedor} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} placeholder="Droguería / Laboratorio" />
            </Field>
            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
