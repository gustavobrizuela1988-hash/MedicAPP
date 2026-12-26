import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/PageHeader";
import { Button, Field, Select, TextInput } from "@/components/forms/FormField";
import { fmtFecha, money, toISODate } from "@/lib/clinica";

export const Route = createFileRoute("/_authed/saas-pagos")({ component: SaasPagos });

const TIPOS = ["Venta nueva", "Renovación", "Abono", "Instalación", "Otro"];
const METODOS = ["Efectivo", "Pago móvil", "Transferencia", "Zelle", "Binance / USDT", "Punto de venta", "Otro"];
const nuevo = () => ({ centro_id: "", fecha: toISODate(new Date()), tipo: "Venta nueva", precio: "", pagado: "", moneda: "USD", tasa: "", metodo: "Pago móvil", vence: "", referencia: "", notas: "" });

function SaasPagos() {
  const { user } = useAuth();
  const [centros, setCentros] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [form, setForm] = useState(nuevo);
  const [abierto, setAbierto] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    const [c, p] = await Promise.all([
      base44.entities.Centro.list({ limit: 500 }),
      base44.entities.PagoCliente.list({ sort: "-fecha", limit: 1000 }),
    ]);
    setCentros(c?.items || []);
    setPagos(p?.items || []);
  };

  useEffect(() => {
    if (user?.role === "admin") cargar().catch((e) => setError(e.message));
  }, [user]);

  if (user?.role !== "admin") return <p className="surface p-6 text-[13px]">Solo la cuenta propietaria puede ver los cobros.</p>;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const esVenta = form.tipo !== "Abono";
  const nombre = (id) => centros.find((c) => c.id === id)?.nombre || "Cliente eliminado";

  const guardar = async () => {
    const tasa = Number(form.tasa);
    const aUsd = (v) => (form.moneda === "Bs" ? Number((Number(v) / tasa).toFixed(2)) : Number(v));
    if (!form.centro_id) return setError("Seleccione el cliente.");
    if (form.moneda === "Bs" && !(tasa > 0)) return setError("Escriba la tasa (Bs por 1 USD).");
    if (!(Number(form.pagado) >= 0) || (!esVenta && !(Number(form.pagado) > 0))) return setError("Revise el monto pagado.");
    if (esVenta && !(Number(form.precio) > 0)) return setError("Escriba el precio acordado.");
    setError("");
    setGuardando(true);
    try {
      await base44.entities.PagoCliente.create({
        ...form,
        precio: esVenta ? aUsd(form.precio) : 0,
        pagado: aUsd(form.pagado || 0),
        ...(form.moneda === "Bs" ? { tasa, pagado_bs: Number(form.pagado || 0) } : { tasa: "" }),
        vence: esVenta ? form.vence : "",
      });
      setForm(nuevo());
      await cargar();
    } catch (e) {
      setError(e.message || "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id) => {
    if (abierto !== `x${id}`) return setAbierto(`x${id}`);
    await base44.entities.PagoCliente.delete(id);
    setAbierto("");
    cargar();
  };

  const hoy = toISODate(new Date());
  const pronto = toISODate(new Date(Date.now() + 15 * 864e5));
  const resumen = centros
    .map((c) => {
      const suyos = pagos.filter((p) => p.centro_id === c.id);
      const saldo = suyos.reduce((t, p) => t + Number(p.precio || 0) - Number(p.pagado || 0), 0);
      const vence = suyos.map((p) => p.vence).filter(Boolean).sort().pop() || "";
      const estado = !vence ? "Sin fecha" : vence < hoy ? "Vencido" : vence <= pronto ? "Por vencer" : "Vigente";
      return { id: c.id, nombre: c.nombre, saldo, vence, estado, n: suyos.length };
    })
    .filter((r) => r.n)
    .sort((a, b) => (a.vence || "9").localeCompare(b.vence || "9"));

  const cobradoMes = pagos.filter((p) => p.fecha?.startsWith(hoy.slice(0, 7))).reduce((t, p) => t + Number(p.pagado || 0), 0);
  const porCobrar = resumen.reduce((t, r) => t + Math.max(r.saldo, 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Consola del propietario" title="Cobros y renovaciones" description="Ventas, renovaciones y abonos de sus clientes. Totales en USD." />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface p-4"><p className="field-label">Cobrado este mes</p><p className="font-heading text-2xl font-semibold">${money(cobradoMes)}</p></div>
        <div className="surface p-4"><p className="field-label">Por cobrar</p><p className="font-heading text-2xl font-semibold text-destructive">${money(porCobrar)}</p></div>
      </div>

      <div className="surface grid gap-3 p-4 sm:grid-cols-3">
        <Field label="Cliente">
          <Select value={form.centro_id} onChange={set("centro_id")}>
            <option value="">Seleccione…</option>
            {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Select>
        </Field>
        <Field label="Tipo"><Select value={form.tipo} onChange={set("tipo")}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Fecha"><TextInput type="date" value={form.fecha} onChange={set("fecha")} /></Field>
        <Field label="Moneda">
          <Select value={form.moneda} onChange={(e) => setForm((f) => ({ ...f, moneda: e.target.value, precio: "", pagado: "" }))}>
            <option value="USD">USD</option>
            <option value="Bs">Bs</option>
          </Select>
        </Field>
        {form.moneda === "Bs" && <Field label="Tasa (Bs por 1 USD)"><TextInput type="number" value={form.tasa} onChange={set("tasa")} /></Field>}
        {esVenta && <Field label={`Precio acordado (${form.moneda})`}><TextInput type="number" value={form.precio} onChange={set("precio")} /></Field>}
        <Field label={`Pagado ahora (${form.moneda})`}><TextInput type="number" value={form.pagado} onChange={set("pagado")} /></Field>
        <Field label="Método de pago"><Select value={form.metodo} onChange={set("metodo")}>{METODOS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        {esVenta && <Field label="Vence / renovar el"><TextInput type="date" value={form.vence} onChange={set("vence")} /></Field>}
        <Field label="Referencia"><TextInput value={form.referencia} onChange={set("referencia")} /></Field>
        <Field label="Notas" className="sm:col-span-2"><TextInput value={form.notas} onChange={set("notas")} /></Field>
        {error && <p className="text-[12px] text-destructive sm:col-span-3">{error}</p>}
        <div className="sm:col-span-3"><Button onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Registrar"}</Button></div>
      </div>

      <div className="surface divide-y divide-border">
        <p className="px-4 py-3 text-[13px] font-semibold">Estado por cliente</p>
        {resumen.length === 0 && <p className="px-4 py-4 text-[12px] text-muted-foreground">Sin registros todavía.</p>}
        {resumen.map((r) => (
          <div key={r.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 text-[12.5px]">
            <span className="font-semibold">{r.nombre}</span>
            <span className={r.estado === "Vencido" ? "text-destructive" : r.estado === "Por vencer" ? "text-amber-600" : ""}>
              {r.estado}{r.vence && ` · ${fmtFecha(r.vence)}`} · {r.saldo > 0 ? `Debe $${money(r.saldo)}` : r.saldo < 0 ? `A favor $${money(-r.saldo)}` : "Sin deuda"}
            </span>
          </div>
        ))}
      </div>

      <div className="surface divide-y divide-border">
        <p className="px-4 py-3 text-[13px] font-semibold">Historial (toque un registro para ver el detalle)</p>
        {pagos.map((p) => (
          <div key={p.id} className="px-4 py-2.5 text-[12.5px]">
            <button type="button" className="flex w-full justify-between gap-2 text-left" onClick={() => setAbierto(abierto === p.id ? "" : p.id)}>
              <span><b>{nombre(p.centro_id)}</b> · {p.tipo} · {fmtFecha(p.fecha)}</span>
              <b>${money(p.pagado)}</b>
            </button>
            {(abierto === p.id || abierto === `x${p.id}`) && (
              <div className="mt-2 space-y-1 text-[12px] text-muted-foreground">
                <p>Método: {p.metodo} · Referencia: {p.referencia || "—"}</p>
                {p.precio > 0 && <p>Precio acordado: ${money(p.precio)}</p>}
                {p.moneda === "Bs" && <p>Pagado Bs {money(p.pagado_bs)} a tasa {p.tasa}</p>}
                {p.vence && <p>Vence: {fmtFecha(p.vence)}</p>}
                <p>Notas: {p.notas || "—"}</p>
                <button type="button" className="font-semibold text-destructive" onClick={() => eliminar(p.id)}>
                  {abierto === `x${p.id}` ? "Toque otra vez para eliminar" : "Eliminar"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
