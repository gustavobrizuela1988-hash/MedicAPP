import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle, QrCode, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Button, Field, TextInput } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/ui/password-input";

export const Route = createFileRoute("/_authed/saas-whatsapp")({ component: SaasWhatsapp });

function SaasWhatsapp() {
  const [registroId, setRegistroId] = useState(null);
  const [phoneId, setPhoneId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [token, setToken] = useState("");
  const [bridgeUrl, setBridgeUrl] = useState("");
  const [qrSeed, setQrSeed] = useState(() => `medicapp-wa-${Date.now()}`);
  const [testTo, setTestTo] = useState("");
  const [testMsg, setTestMsg] = useState("Hola, prueba de conexión desde MedicApp WhatsApp Cloud.");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    base44.entities.ConfiguracionWhatsApp.list({ limit: 1 })
      .then((p) => {
        const cfg = (p?.items || [])[0];
        if (cfg) {
          setRegistroId(cfg.id);
          setPhoneId(cfg.phone_id || "");
          setWabaId(cfg.waba_id || "");
          setToken(cfg.token || "");
          setBridgeUrl(cfg.bridge_url || "");
        }
      })
      .catch(() => {});
  }, []);

  const guardar = async (e) => {
    e.preventDefault();
    const payload = {
      phone_id: phoneId.trim(),
      waba_id: wabaId.trim(),
      token: token.trim(),
      bridge_url: bridgeUrl.trim(),
    };
    if (registroId) {
      await base44.entities.ConfiguracionWhatsApp.update(registroId, payload);
    } else {
      const creado = await base44.entities.ConfiguracionWhatsApp.create(payload);
      setRegistroId(creado.id);
    }
    toast.success("Credenciales de WhatsApp guardadas en la base de datos.");
  };

  const enviarPrueba = async (e) => {
    e.preventDefault();
    if (!phoneId.trim() || !token.trim()) {
      toast.error("Primero ingresa tu Phone Number ID y Token de Meta WhatsApp Cloud.");
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumberId: phoneId.trim(),
          accessToken: token.trim(),
          to: testTo,
          message: testMsg,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Error enviando prueba");
      toast.success("¡Mensaje enviado con éxito vía Meta WhatsApp Cloud API!");
    } catch (err) {
      toast.error(err?.message || "No se pudo enviar el mensaje de prueba.");
    } finally {
      setEnviando(false);
    }
  };

  const qrPayload = bridgeUrl.trim()
    ? `${bridgeUrl.trim()}?session=${qrSeed}`
    : `https://wa.me/${testTo.replace(/[^\d]/g, "") || "584140000000"}?text=${encodeURIComponent("Conexión MedicApp")}`;
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=190x190&margin=4&data=${encodeURIComponent(qrPayload)}`;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Canales de Mensajería Real"
        title="Configuración WhatsApp Cloud (Meta) / QR"
        description="Conecta la API oficial de Meta (WhatsApp Cloud) para enviar mensajes desde la Bandeja sin depender de un teléfono encendido, o vincula un puente QR."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={guardar} className="surface space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Cloud API (Meta Developers)
          </h2>
          <p className="text-[11.5px] text-muted-foreground">
            Obtén estos datos en <strong>developers.facebook.com → Tu App → WhatsApp → API Setup</strong>.
          </p>
          <Field label="Phone Number ID">
            <TextInput value={phoneId} onChange={(e) => setPhoneId(e.target.value)} placeholder="Ej: 1048291034812" />
          </Field>
          <Field label="WhatsApp Business Account ID (WABA)">
            <TextInput value={wabaId} onChange={(e) => setWabaId(e.target.value)} placeholder="Ej: 994812039411" />
          </Field>
          <Field label="Token permanente de acceso (Meta)">
            <PasswordInput value={token} onChange={(e) => setToken(e.target.value)} placeholder="EAAG..." />
          </Field>
          <Field label="URL Puente QR / Evolution API (opcional)" hint="Solo si usas un servidor propio de WhatsApp Web QR.">
            <TextInput value={bridgeUrl} onChange={(e) => setBridgeUrl(e.target.value)} placeholder="https://tu-servidor-baileys.com/instance" />
          </Field>
          <Button type="submit" className="w-full">
            <ShieldCheck className="h-3.5 w-3.5" /> Guardar credenciales
          </Button>
        </form>

        <div className="space-y-5">
          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[14px] font-semibold">
                <QrCode className="h-4 w-4 text-amber-600" /> Código QR de vinculación / prueba
              </h2>
              <button
                type="button"
                onClick={() => setQrSeed(`medicapp-wa-${Date.now()}`)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-secondary"
              >
                <RefreshCw className="h-3 w-3" /> Regenerar QR
              </button>
            </div>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {bridgeUrl.trim()
                ? "Escanea este QR con tu puente Baileys/Evolution configurado."
                : "Escanea para probar el enlace directo a tu línea comercial, o configura Meta Cloud API a la izquierda."}
            </p>
            <div className="my-4 flex justify-center">
              <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
                <img src={qrImg} alt="Código QR WhatsApp" className="h-[180px] w-[180px]" />
              </div>
            </div>
          </div>

          <form onSubmit={enviarPrueba} className="surface space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Probar envío real por Meta Cloud API
            </h2>
            <Field label="Número destino (con código de país, sin +)">
              <TextInput value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="584141234567" required />
            </Field>
            <Field label="Mensaje de prueba">
              <TextInput value={testMsg} onChange={(e) => setTestMsg(e.target.value)} required />
            </Field>
            <Button type="submit" disabled={enviando} className="w-full">
              <Send className="h-3.5 w-3.5" /> {enviando ? "Enviando…" : "Enviar WhatsApp de prueba"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
