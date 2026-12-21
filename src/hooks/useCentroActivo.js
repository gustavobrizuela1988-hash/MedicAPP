import { useEffect, useState } from "react";
import { catalogo } from "@/lib/catalogo";
import { useAuth } from "@/lib/AuthContext";
import { centroOperacion } from "@/lib/centroActual";
import { TODAS_LAS_FEATURES, featuresDe } from "@/lib/modulos";

// Resuelve el centro del usuario y el módulo contratado, que define qué
// secciones del CRM ve. El propietario (rol admin) trabaja solo con la base de
// clientes; cuando entra a un centro ve las secciones de ese centro.
export default function useCentroActivo() {
  const { user, isLoadingAuth } = useAuth();
  const [centro, setCentro] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enCentro, setEnCentro] = useState(false);

  useEffect(() => {
    const revisar = () => setEnCentro(Boolean(centroOperacion()));
    revisar();
    window.addEventListener("medicapp:centro-cambio", revisar);
    return () => window.removeEventListener("medicapp:centro-cambio", revisar);
  }, []);

  useEffect(() => {
    if (isLoadingAuth) return;
    let activo = true;
    const centroId = centroOperacion()?.id || user?.centro_id;
    if (!centroId) {
      setCentro(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    catalogo.centro(centroId)
      .then((c) => {
        if (activo) setCentro(c);
      })
      .catch(() => {
        if (activo) setCentro(null);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [user, isLoadingAuth, enCentro]);

  const esPropietario = user?.role === "admin";
  let features;
  if (!esPropietario) {
    const delModulo = featuresDe(centro?.modulo);
    if (user?.cargo !== "Administrador" && Array.isArray(user?.permisos) && user.permisos.length > 0) {
      features = delModulo.filter((f) => user.permisos.includes(f));
    } else {
      features = delModulo;
    }
  } else if (!enCentro) {
    features = [];
  } else {
    features = centro ? featuresDe(centro.modulo) : TODAS_LAS_FEATURES;
  }

  return { centro, cargando, esPropietario, enCentro, features, user };
}