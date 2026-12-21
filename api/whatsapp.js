export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { phoneNumberId, accessToken, to, message, templateName, languageCode = "es" } = body;

    if (!phoneNumberId || !accessToken) {
      return res.status(400).json({ error: "Falta Phone Number ID o Access Token de Meta WhatsApp Cloud." });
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

    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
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
