import { useEffect, useMemo, useState } from "react";
import { Building2, CheckCircle2, Plus, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { catalogo } from "@/lib/catalogo";
import { conCentro, filtroCentro } from "@/lib/centroActual";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { money, toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

const ASEGURADORAS = ["Seguros Caracas", "Mercantil Seguros", "Mapfre", "Banesco Seguros", "Pirámide", "Universitas", "Otra"];
const ESTADOS_AVAL = ["En revisión", "Aprobada", "Facturada", "Cobrada"];

export default function SegurosComisionesTab({ movimientos = [], tasaDia = 52 }) {
  const [avales, setAvales] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    aseguradora: ASEGURADORAS[0],
    paciente_nombre: "",
    medico_nombre: "",
    numero_carta_aval: "",
    fecha: toISODate(new Date()),
    monto_aprobado: "",
    monto_copago: "0",
    estado: "En revisión",
  });

  const cargar = async () => {
    const f = await filtroCentro();
    const [page, meds] = await Promise.all([
      base44.entities.CartaAval.filter(f, { sort: "-fecha", limit: 200 }),
      catalogo.medicos(),
    ]);
    setAvales(page?.items || []);
    setMedicos(meds || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  const guardarAval = async (e) => {
    e.preventDefault();
    if (!form.paciente_nombre.trim() || !form.numero_carta_aval.trim()) {
      toast.error("Indique paciente y número de carta aval.");
      return;
    }
    await base44.entities.CartaAval.create(
      await conCentro({
        ...form,
        monto_aprobado: Number(form.monto_aprobado) || 0,
        monto_copago: Number(form.monto_copago) || 0,
      })
    );
    toast.success("Carta aval registrada.");
    setOpen(false);
    cargar();
  };

  const cambiarEstadoAval = async (aval, estado) => {
    await base44.entities.CartaAval.update(aval.id, { estado });
    setAvales((prev) => prev.map((a) => (a.id === aval.id ? { ...a, estado } : a)));
    toast.success("Estado de carta aval actualizado.");
  };

  const eliminarAval = async (aval) => {
    if (!window.confirm(`¿Eliminar carta aval ${aval.numero_carta_aval}?`)) return;
    await base44.entities.CartaAval.delete(aval.id);
    setAvales((prev) => prev.filter((a) => a.id !== aval.id));
  };

  // Cálculo automático de comisiones por médico desde los ingresos registrados
  const comisionesPorMedico = useMemo(() => {
    const map = new Map();
    for (const m of movimientos) {
      if (m.tipo !== "Ingreso" || !m.medico_nombre) continue;
      const pct = Number(m.comision_pct ?? 50);
      const bruto = Number(m.monto || 0);
      const comision = (bruto * pct) / 100;
      const cur = map.get(m.medico_nombre) || { medico: m.medico_nombre, consultas: 0, bruto: 0, comision: 0 };
      cur.consultas += 1;
      cur.bruto += bruto;
      cur.comision += comision;
      map.set(m.medico_nombre, cur);
    }
    return Array.from(map.values());
  }, [movimientos]);

  const totalPorCobrarHcm = avales
    .filter((a) => a.estado !== "Cobrada")
    .reduce((acc, a) => acc + Number(a.monto_aprobado || 0), 0);

  return (
    <div className="space-y-6">
      {/* Seguros HCM y Cartas Avales */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <ShieldCheck className="h-4 w-4 text-primary" /> Seguros HCM y Cartas Avales
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Pendiente por cobrar a aseguradoras: <strong className="text-primary">${money(totalPorCobrarHcm)}</strong> (Bs {money(totalPorCobrarHcm * tasaDia)})
            </p>
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Nueva Carta Aval
          </Button>
        </div>

        {avales.length === 0 ? (
          <div className="surface flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Building2 className="h-7 w-7 text-muted-foreground/50" />
            <p className="text-[13px] font-medium">Sin cartas avales registradas</p>
            <p className="text-[12px] text-muted-foreground">Controla montos aprobados, copagos del paciente y cobros a seguros HCM.</p>
          </div>
        ) : (
          <div className="surface overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2.5">Aseguradora / N° Aval</th>
                  <th className="px-4 py-2.5">Paciente / Médico</th>
                  <th className="px-4 py-2.5">Aprobado HCM</th>
                  <th className="px-4 py-2.5">Copago</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {avales.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <p className="text-[13px] font-semibold">{a.aseguradora}</p>
                      <p className="font-mono text-[11px] text-primary">{a.numero_carta_aval}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px]">
                      <p className="font-medium">{a.paciente_nombre}</p>
                      <p className="text-muted-foreground">{a.medico_nombre || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-[13px] font-semibold text-primary">${money(a.monto_aprobado)}</td>
                    <td className="px-4 py-3 text-[12px]">${money(a.monto_copago)}</td>
                    <td className="px-4 py-3">
                      <Select value={a.estado} onChange={(e) => cambiarEstadoAval(a, e.target.value)} className="h-8 w-[140px] py-0 text-[11.5px]">
                        {ESTADOS_AVAL.map((es) => <option key={es}>{es}</option>)}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => eliminarAval(a)} className="rounded-md p-1.5 text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Comisiones Médicas */}
      <section className="space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <UserCheck className="h-4 w-4 text-primary" /> Comisiones Médicas del Mes
          </h2>
          <p className="text-[12px] text-muted-foreground">
            Cálculo automático según los ingresos asignados a cada médico y su porcentaje de comisión.
          </p>
        </div>

        {comisionesPorMedico.length === 0 ? (
          <div className="surface px-4 py-8 text-center text-[12px] text-muted-foreground">
            Al registrar un ingreso en "Ingresos y egresos", selecciona el médico y su % de comisión para calcular su liquidación aquí.
          </div>
        ) : (
          <div className="surface overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2.5">Médico</th>
                  <th className="px-4 py-2.5">Atenciones</th>
                  <th className="px-4 py-2.5">Facturado bruto</th>
                  <th className="px-4 py-2.5">Comisión a pagar (USD)</th>
                  <th className="px-4 py-2.5">Equivalente Bs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {comisionesPorMedico.map((c) => (
                  <tr key={c.medico}>
                    <td className="px-4 py-3 text-[13px] font-semibold">{c.medico}</td>
                    <td className="px-4 py-3 text-[12px]">{c.consultas}</td>
                    <td className="px-4 py-3 text-[12.5px]">${money(c.bruto)}</td>
                    <td className="px-4 py-3 font-heading text-[14px] font-semibold text-emerald-700">${money(c.comision)}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">Bs {money(c.comision * tasaDia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Carta Aval HCM</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardarAval} className="grid gap-3 sm:grid-cols-2">
            <Field label="Aseguradora" className="sm:col-span-2">
              <Select value={form.aseguradora} onChange={(e) => setForm({ ...form, aseguradora: e.target.value })}>
                {ASEGURADORAS.map((a) => <option key={a}>{a}</option>)}
              </Select>
            </Field>
            <Field label="N° Carta Aval">
              <TextInput value={form.numero_carta_aval} onChange={(e) => setForm({ ...form, numero_carta_aval: e.target.value })} placeholder="AV-2026-001" required />
            </Field>
            <Field label="Fecha">
              <TextInput type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
            </Field>
            <Field label="Paciente" className="sm:col-span-2">
              <TextInput value={form.paciente_nombre} onChange={(e) => setForm({ ...form, paciente_nombre: e.target.value })} required />
            </Field>
            <Field label="Médico tratante" className="sm:col-span-2">
              <Select value={form.medico_nombre} onChange={(e) => setForm({ ...form, medico_nombre: e.target.value })}>
                <option value="">Seleccionar médico…</option>
                {medicos.map((m) => <option key={m.id} value={m.nombre_completo}>{m.nombre_completo}</option>)}
              </Select>
            </Field>
            <Field label="Monto aprobado HCM ($)">
              <TextInput type="number" step="any" min="0" value={form.monto_aprobado} onChange={(e) => setForm({ ...form, monto_aprobado: e.target.value })} required />
            </Field>
            <Field label="Copago paciente ($)">
              <TextInput type="number" step="any" min="0" value={form.monto_copago} onChange={(e) => setForm({ ...form, monto_copago: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit"><CheckCircle2 className="h-3.5 w-3.5" /> Guardar Aval</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
