import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrLocal({ value, size = 140, className = "", style }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    if (!value) {
      setSrc("");
      return;
    }
    QRCode.toDataURL(String(value), {
      width: Math.max(size * 2, 220),
      margin: 2,
      errorCorrectionLevel: "L",
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) return null;
  return <img src={src} alt="Código QR" className={className} style={{ width: size, height: size, ...style }} />;
}
