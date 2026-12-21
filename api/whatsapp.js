export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { action = "send", phoneNumberId, accessToken, to, message, templateName, languageCode = "es", bridgeUrl, bridgeApiKey, instanceName } = body;

    // Modo Puente QR (Evolution API / WAHA) para obtener QR real de vinculación
    if (action === "qr" && bridgeUrl) {
      const base = bridgeUrl.replace(/\/+$/, "");
      const inst = encodeURIComponent(instanceName || "medicapp");
      const qrRes = await fetch(`${base}/instance/connect/${inst}`, {
        method: "GET",
        headers: {
          ...(bridgeApiKey ? { apikey: bridgeApiKey } : {}),
        },
      });
      const qrData = await qrRes.json().catch(() => ({}));
      if (!qrRes.ok) {
        return res.status(qrRes.status).json({ error: qrData?.message || "No se pudo obtener el QR del servidor puente." });
      }
      return res.status(200).json({ ok: true, qr: qrData?.base64 || qrData?.qrcode?.base64 || qrData?.code || null, data: qrData });
    }

    if (action === "send_bridge" && bridgeUrl) {
      const cleanTo = String(to || "").replace(/[^\d]/g, "");
      const base = bridgeUrl.replace(/\/+$/, "");
      const inst = encodeURIComponent(instanceName || "medicapp");
      const bRes = await fetch(`${base}/message/sendText/${inst}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(bridgeApiKey ? { apikey: bridgeApiKey } : {}),
        },
        body: JSON.stringify({ number: cleanTo, text: String(message || "") }),
      });
      const bData = await bRes.json().catch(() => ({}));
      if (!bRes.ok) {
        return res.status(bRes.status).json({ error: bData?.message || "Error enviando por servidor puente QR." });
      }
      return res.status(200).json({ ok: true, data: bData });
    }

    // Modo Oficial Meta WhatsApp Cloud API
    const finalPhoneId = String(phoneNumberId || process.env.META_WA_PHONE_NUMBER_ID || "").trim();
    const finalToken = String(accessToken || process.env.META_WA_ACCESS_TOKEN || "").trim();

    if (!finalPhoneId || !finalToken) {
      return res.status(400).json({ error: "Falta Phone Number ID o Access Token de Meta WhatsApp Cloud." });
    }
    if (finalPhoneId.startsWith("+")) {
      return res.status(400).json({
        error: "En 'Phone Number ID' debes colocar el ID numérico de Meta (ej. 1048291034812), NO tu número +58.",
      });
    }
    if (!finalToken.startsWith("EAA")) {
      return res.status(400).json({
        error: "El Token de Meta debe comenzar por 'EAA...'. Verifica que el navegador no haya autocompletado tu contraseña.",
      });
    }
    const cleanTo = String(to || "").replace(/[^\d]/g, "");
    if (!cleanTo) {
      return res.status(400).json({ error: "Número de teléfono destino inválido." });
    }

    const payload = templateName
      ? {
          messaging_product: "whatsapp",
          to: cleanTo,
          type: "template",
          template: { name: templateName, language: { code: languageCode } },
        }
      : {
          messaging_product: "whatsapp",
          to: cleanTo,
          type: "text",
          text: { preview_url: false, body: String(message || "Mensaje desde MedicApp") },
        };

    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(finalPhoneId)}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${finalToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await metaRes.json().catch(() => ({}));
    if (!metaRes.ok) {
      return res.status(metaRes.status).json({
        error: data?.error?.message || "Error al enviar mediante Meta WhatsApp Cloud API",
        details: data,
      });
    }

    return res.status(200).json({ ok: true, data });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Error interno enviando WhatsApp" });
  }
}
