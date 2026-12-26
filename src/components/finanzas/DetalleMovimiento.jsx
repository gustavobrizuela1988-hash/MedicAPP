import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtFecha, money } from "@/lib/clinica";

export default function DetalleMovimiento({ movimiento: m, onClose }) {
  const filas = [
    ["Tipo", m.tipo],
    ["Fecha", fmtFecha(m.fecha)],
    ["Concepto", m.concepto],
    ["Categoría", m.categoria],
    ["Área", m.area],
    ["Cantidad", m.cantidad],
    ["Monto (USD)", `$${money(m.monto)}`],
    ["Monto en Bs", m.moneda === "Bs" && `Bs ${money(m.monto_bs)}`],
    ["Tasa usada", m.moneda === "Bs" && m.tasa],
    ["Método de pago", m.metodo_pago || "Efectivo"],
    ["Paciente / Proveedor", m.paciente_nombre],
    ["Lote / Referencia", m.lote || m.referencia],
    ["Registrado por", m.usuario_nombre],
  ].filter(([, v]) => v);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalle del pago</DialogTitle>
        </DialogHeader>
        <dl className="divide-y divide-border">
          {filas.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2 text-[13px]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
