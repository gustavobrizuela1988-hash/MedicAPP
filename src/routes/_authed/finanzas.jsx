import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Plus, Trash2, Wallet } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { filtroCentro } from "@/lib/centroActual";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/forms/FormField";
import MovimientoForm from "@/components/finanzas/MovimientoForm";
import { fmtFecha, money, toISODate } from "@/lib/clinica";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/finanzas")({ component: Finanzas });

const mesActual = () => toISODate(new Date()).slice(0, 7);

function Finanzas() {
  const { user } = useAuth();
  const [mes, setMes] = useState(mesActual);
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [nuevo, setNuevo] = useState(false);
  const [tipo, setTipo] = useState("");

  const cargar = async () => {
    setCargando(true);
    const f = await filtroCentro();
    const inicio = `${mes}-01`;
    const fin = `${mes}-31`;
    const page = await base44.entities.Movimiento.filter(
      { ...f, fecha: { $gte: inicio, $lte: fin } },
      { sort: "-fecha", limit: 200 }
    );
    setMovimientos(page?.items || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, [mes]);

  const visibles = useMemo(
    () => movimientos.filter((m) => !tipo || m.tipo === tipo),
    [movimientos, tipo]
  );

  const ingresos = movimientos.filter((m) => m.tipo === "Ingreso").reduce((t, m) => t + Number(m.monto || 0), 0);
  const egresos = movimientos.filter((m) => m.tipo === "Egreso").reduce((t, m) => t + Number(m.monto || 0), 0);
  const balance = ingresos - egresos;

  const eliminar = async (m) => {
    await base44.entities.Movimiento.delete(m.id);
    setMovimientos((prev) => prev.filter((x) => x.id !== m.id));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Control financiero"
        title="Ingresos y egresos"
        description="Registre lo que entra por consultas y tratamientos y lo que sale por insumos, nómina o servicios."
      >
        <input
          type="month"
          value={mes}
          onChange={(e) => setMes(e.target.value || mesActual())}
          className="h-9 rounded-lg border border-border bg-card px-3 text-[12.5px] font-medium text-foreground shadow-sm outline-none focus:border-primary/60"
        />
        <Button onClick={() => setNuevo(true)}>
          <Plus className="h-3.5 w-3.5" /> Nuevo movimiento
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Ingresos del mes", valor: ingresos, icon: ArrowUpRight, tono: "text-emerald-600" },
          { label: "Egresos del mes", valor: egresos, icon: ArrowDownRight, tono: "text-destructive" },
          { label: "Balance", valor: balance, icon: Wallet, tono: balance >= 0 ? "text-primary" : "text-destructive" },
        ].map((k) => (
          <div key={k.label} className="surface p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">{k.label}</p>
              <k.icon className={cn("h-4 w-4", k.tono)} />
            </div>
            <p className={cn("mt-1 font-heading text-2xl font-semibold", k.tono)}>${money(k.valor)}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[
          { id: "", label: "Todos" },
          { id: "Ingreso", label: "Ingresos" },
          { id: "Egreso", label: "Egresos" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setTipo(f.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all",
              tipo === f.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-secondary"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {cargando ? (
        <div className="h-40 animate-pulse rounded-2xl bg-secondary/60" />
      ) : visibles.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-14 text-center">
          <Wallet className="h-7 w-7 text-muted-foreground/50" />
          <p className="text-[13px] font-medium">Sin movimientos en este mes</p>
          <p className="text-[12px] text-muted-foreground">Registre el primero con “Nuevo movimiento”.</p>
        </div>
      ) : (
        <div className="surface divide-y divide-border">
          {visibles.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                      m.tipo === "Ingreso" ? "bg-emerald-500/12 text-emerald-700" : "bg-destructive/10 text-destructive"
                    )}
                  >
                    {m.categoria}
                  </span>
                  {m.concepto || m.paciente_nombre || "Movimiento"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {fmtFecha(m.fecha)}
                  {m.paciente_nombre ? ` · ${m.paciente_nombre}` : ""}
                  {m.metodo_pago ? ` · ${m.metodo_pago}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p
                  className={cn(
                    "font-heading text-[14px] font-semibold",
                    m.tipo === "Ingreso" ? "text-emerald-700" : "text-destructive"
                  )}
                >
                  {m.tipo === "Ingreso" ? "+" : "−"}${money(Number(m.monto || 0))}
                </p>
                <button
                  onClick={() => eliminar(m)}
                  title="Eliminar movimiento"
                  className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {nuevo && (
        <MovimientoForm
          usuario={user}
          onOpenChange={(v) => !v && setNuevo(false)}
          onSaved={() => cargar()}
        />
      )}
    </div>
  );
}