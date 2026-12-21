import { useEffect, useState } from "react";
import { catalogo } from "@/lib/catalogo";
import { hexAHsl } from "@/lib/clinica";

// Identidad visual del centro activo: nombre comercial, logo y colores.
// Cada centro puede tener los suyos sin afectar a los demás.
export default function useMarca() {
  const [marca, setMarca] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const recargar = () => setVersion((v) => v + 1);
    window.addEventListener("medicapp:centro-cambio", recargar);
    return () => window.removeEventListener("medicapp:centro-cambio", recargar);
  }, []);

  useEffect(() => {
    let activo = true;
    catalogo
      .configuracion()
      .then((cfg) => {
        if (activo) setMarca(cfg);
      })
      .catch(() => {
        if (activo) setMarca(null);
      });
    return () => {
      activo = false;
    };
  }, [version]);

  const primario = hexAHsl(marca?.color_primario);
  const secundario = hexAHsl(marca?.color_secundario);

  return { marca, primario, secundario };
}