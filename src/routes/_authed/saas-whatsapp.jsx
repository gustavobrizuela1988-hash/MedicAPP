import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle, QrCode, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Button, Field, TextInput } from "@/components/forms/FormField";

export const Route = createFileRoute("/_authed/saas-whatsapp")({ component: SaasWhatsapp });

function SaasWhatsapp() {
  const [phoneId, setPhoneId] = useState("1048291034812");
  const [wabaId, setWabaId] = useState("994812039411");
  const [token, setToken] = useState("");
  const [qrConectado, setQrConectado] = useState(true);

  const guardar = (e) => {
    e.preventDefault();
    toast.success("Configuración de WhatsApp Cloud guardada.");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Canales de Mensajería"
        title="Configuración WhatsApp Cloud / QR"
        description="Conecta la API oficial de Meta (WhatsApp Cloud) o vincula una sesión QR para la Bandeja Comercial."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={guardar} className="surface space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Cloud API (Meta)
          </h2>
          <Field label="Phone Number ID">
            <TextInput value={phoneId} onChange={(e) => setPhoneId(e.target.value)} />
          </Field>
          <Field label="WhatsApp Business Account ID">
            <TextInput value={wabaId} onChange={(e) => setWabaId(e.target.value)} />
          </Field>
          <Field label="Token permanente de acceso">
            <TextInput type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="EAAG..." />
          </Field>
          <Button type="submit">
            <ShieldCheck className="h-3.5 w-3.5" /> Guardar credenciales Cloud
          </Button>
        </form>

        <div className="surface flex flex-col justify-between p-5">
          <div>
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <QrCode className="h-4 w-4 text-amber-600" /> Conexión rápida por Código QR
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Útil para líneas comerciales de ventas y demostraciones rápidas sin aprobación de plantillas.
            </p>
            <div className="my-5 flex items-center justify-center">
              <div className="grid h-36 w-36 place-items-center rounded-2xl border-2 border-dashed border-border bg-secondary/40 text-center">
                {qrConectado ? (
                  <div className="space-y-1 text-emerald-700">
                    <CheckCircle2 className="mx-auto h-8 w-8" />
                    <p className="text-[11.5px] font-semibold">Sesión conectada</p>
                  </div>
                ) : (
                  <QrCode className="h-16 w-16 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>
          <Button variant="outline" onClick={() => setQrConectado((v) => !v)} className="w-full">
            {qrConectado ? "Desconectar sesión QR" : "Generar nuevo código QR"}
          </Button>
        </div>
      </div>
    </div>
  );
}
