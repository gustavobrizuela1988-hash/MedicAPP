import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, ExternalLink, MessageCircle, QrCode, RefreshCw, Send, ShieldCheck } from "lucide-react";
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
  const [bridgeKey, setBridgeKey] = useState("");
  const [instanceName, setInstanceName] = useState("medicapp");
  const [qrReal, setQrReal] = useState(null);
  const [cargandoQr, setCargandoQr] = useState(false);
  const [testTo, setTestTo] = useState("584244583261");
  const [testMsg, setTestMsg] = useState("Hola, prueba de conexión desde MedicApp WhatsApp.");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    base44.entities.ConfiguracionWhatsApp.list({ limit: 1 })
      .then((p) => {
        const cfg = (p?.items || [])[0];
        if (cfg) {
          setRegistroId(cfg.id);
          setPhoneId(String(cfg.phone_id || "").startsWith("+") ? "" : cfg.phone_id || "");
          setWabaId(cfg.waba_id === "admin@medicapp.local" ? "" : cfg.waba_id || "");
          setToken(cfg.token === "admin123" ? "" : cfg.token || "");
          setBridgeUrl(cfg.bridge_url || "");
          setBridgeKey(cfg.bridge_key || "");
          setInstanceName(cfg.instance_name || "medicapp");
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
      bridge_key: bridgeKey.trim(),
      instance_name: instanceName.trim() || "medicapp",
    };
    if (registroId) {
      await base44.entities.ConfiguracionWhatsApp.update(registroId, payload);
    } else {
      const creado = await base44.entities.ConfiguracionWhatsApp.create(payload);
      setRegistroId(creado.id);
    }
    toast.success("Configuración guardada.");
  };

  const generarQrReal = async () => {
    if (!bridgeUrl.trim()) {
      toast.error("Para escanear un QR de 'Dispositivos vinculados', primero ingresa la URL de tu servidor Evolution API / WAHA.");
      return;
    }
    setCargandoQr(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "qr",
          bridgeUrl: bridgeUrl.trim(),
          bridgeApiKey: bridgeKey.trim(),
          instanceName: instanceName.trim() || "medicapp",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "No se pudo obtener el QR.");
      if (data.qr) {
        setQrReal(data.qr);
        toast.success("QR real de vinculación generado. Escanéalo en WhatsApp → Dispositivos vinculados.");
      } else {
        toast.info("La instancia ya está conectada o no devolvió QR.");
      }
    } catch (err) {
      toast.error(err?.message || "Error al conectar con el servidor puente QR.");
    } finally {
      setCargandoQr(false);
    }
  };

  const enviarPrueba = async (e) => {
    e.preventDefault();
    if (bridgeUrl.trim()) {
      setEnviando(true);
      try {
        const res = await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "send_bridge",
            bridgeUrl: bridgeUrl.trim(),
            bridgeApiKey: bridgeKey.trim(),
            instanceName: instanceName.trim() || "medicapp",
            to: testTo,
            message: testMsg,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "Error enviando por puente QR");
        toast.success("¡Mensaje enviado por tu sesión QR!");
      } catch (err) {
        toast.error(err?.message);
      } finally {
        setEnviando(false);
      }
      return;
    }

    if (!phoneId.trim() || !token.trim()) {
      toast.error("Ingresa tu Phone Number ID y Token de Meta (EAAG...), o abre por WhatsApp Web directo abajo.");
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

  const waDirectoHref = `https://wa.me/${testTo.replace(/[^\d]/g, "")}?text=${encodeURIComponent(testMsg)}`;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Canales de Mensajería Real"
        title="Configuración WhatsApp Cloud (Meta) / QR"
        description="Elige cómo conectar tu WhatsApp: API Oficial de Meta (recomendado, 100% en Vercel), Puente QR (Evolution API / WAHA) o enlace directo."
      />

      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-[12px] text-amber-950">
        <p className="flex items-center gap-1.5 font-semibold">
          <AlertCircle className="h-4 w-4 text-amber-700" /> ¿Por qué no debes poner tu número +58 en "Phone Number ID" ni tu clave de acceso?
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[11.5px]">
          <li><strong>Phone Number ID</strong> es un código numérico de 15 dígitos que te da Meta en <em>developers.facebook.com → WhatsApp → API Setup</em> (ej. <code>104829103481209</code>), no es tu teléfono <code>+58...</code>.</li>
          <li><strong>Token de Acceso</strong> siempre empieza por <code>EAAG...</code> (asegúrate de que el navegador no haya rellenado tu contraseña <code>admin123</code>).</li>
          <li><strong>Escanear QR desde "Dispositivos vinculados"</strong> requiere conectar un servidor puente como <strong>Evolution API</strong> o <strong>WAHA</strong> en el campo de abajo; Meta Cloud API funciona sin escanear QR y sin tener el teléfono encendido.</li>
        </ul>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={guardar} autoComplete="off" className="surface space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <MessageCircle className="h-4 w-4 text-emerald-600" /> Opción 1: WhatsApp Cloud API (Meta Oficial)
          </h2>
          <Field label="Phone Number ID (15 dígitos de Meta)" hint="Cópialo desde developers.facebook.com → API Setup (no pongas +58).">
            <TextInput
              name="meta_phone_number_id"
              autoComplete="off"
              value={phoneId}
              onChange={(e) => setPhoneId(e.target.value)}
              placeholder="Ej: 104829103481209"
            />
          </Field>
          <Field label="WhatsApp Business Account ID (WABA)" hint="ID numérico de tu cuenta comercial en Meta.">
            <TextInput
              name="meta_waba_id"
              autoComplete="off"
              value={wabaId}
              onChange={(e) => setWabaId(e.target.value)}
              placeholder="Ej: 994812039411220"
            />
          </Field>
          <Field label="Token permanente de acceso (empieza por EAAG...)">
            <PasswordInput
              name="meta_access_token"
              autoComplete="new-password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="EAAG..."
            />
          </Field>

          <div className="border-t border-border pt-3">
            <h3 className="mb-2 text-[13px] font-semibold">Opción 2: Puente QR (Evolution API / WAHA)</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="URL del servidor puente" className="sm:col-span-2">
                <TextInput
                  autoComplete="off"
                  value={bridgeUrl}
                  onChange={(e) => setBridgeUrl(e.target.value)}
                  placeholder="https://tu-evolution-api.com"
                />
              </Field>
              <Field label="Nombre de instancia">
                <TextInput autoComplete="off" value={instanceName} onChange={(e) => setInstanceName(e.target.value)} placeholder="medicapp" />
              </Field>
              <Field label="API Key del puente">
                <PasswordInput autoComplete="new-password" value={bridgeKey} onChange={(e) => setBridgeKey(e.target.value)} placeholder="tu-api-key" />
              </Field>
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="flex-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Guardar configuración
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPhoneId("");
                setWabaId("");
                setToken("");
                setBridgeUrl("");
                setBridgeKey("");
                toast.info("Campos limpiados. Ahora pega tus credenciales reales de Meta o Evolution API.");
              }}
            >
              Limpiar
            </Button>
          </div>
        </form>

        <div className="space-y-5">
          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[14px] font-semibold">
                <QrCode className="h-4 w-4 text-amber-600" /> Vinculación QR (Dispositivos vinculados)
              </h2>
              <button
                type="button"
                onClick={generarQrReal}
                disabled={cargandoQr}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary hover:bg-secondary"
              >
                <RefreshCw className={`h-3 w-3 ${cargandoQr ? "animate-spin" : ""}`} />
                {cargandoQr ? "Conectando…" : "Obtener QR real"}
              </button>
            </div>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {qrReal
                ? "Escanea este código desde tu WhatsApp → Dispositivos vinculados."
                : "Si tienes un servidor Evolution API / WAHA configurado a la izquierda, presiona 'Obtener QR real' para vincular tu teléfono."}
            </p>
            <div className="my-4 flex justify-center">
              {qrReal ? (
                <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
                  <img
                    src={qrReal.startsWith("data:") ? qrReal : `data:image/png;base64,${qrReal}`}
                    alt="QR Real WhatsApp"
                    className="h-[190px] w-[190px]"
                  />
                </div>
              ) : (
                <div className="flex h-[170px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 p-4 text-center">
                  <QrCode className="mb-2 h-10 w-10 text-muted-foreground/60" />
                  <p className="text-[12px] font-medium text-foreground">Sin servidor puente QR conectado</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Usa Meta Cloud API (izquierda) o el envío directo abajo.</p>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={enviarPrueba} className="surface space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Probar envío de WhatsApp
            </h2>
            <Field label="Número destino (con código de país, sin +)">
              <TextInput value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="584244583261" required />
            </Field>
            <Field label="Mensaje de prueba">
              <TextInput value={testMsg} onChange={(e) => setTestMsg(e.target.value)} required />
            </Field>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="submit" disabled={enviando}>
                <Send className="h-3.5 w-3.5" /> {enviando ? "Enviando…" : "Enviar vía API"}
              </Button>
              <a
                href={waDirectoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-500/20"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Enviar por WhatsApp Web
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
