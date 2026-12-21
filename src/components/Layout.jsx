import { useState } from "react";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { Menu, ShieldCheck, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import BrandMark from "@/components/BrandMark";
import DrHelpWidget from "@/components/DrHelpWidget";
import useCentroActivo from "@/hooks/useCentroActivo";
import useMarca from "@/hooks/useMarca";
import { centroOperacion, salirDelCentro } from "@/lib/centroActual";
import { invalidarCatalogo } from "@/lib/catalogo";

const TEMAS_FONDO = {
  claro: { "--background": "180 20% 98%", "--card": "0 0% 100%" },
  menta: { "--background": "162 30% 95%", "--card": "0 0% 100%" },
  azul: { "--background": "210 38% 96%", "--card": "0 0% 100%" },
  marfil: { "--background": "40 33% 96%", "--card": "40 25% 99%" },
  lavanda: { "--background": "255 28% 96%", "--card": "0 0% 100%" },
};

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { centro, esPropietario } = useCentroActivo();
  const { marca, primario, secundario } = useMarca();
  const navigate = useNavigate();
  const operacion = esPropietario ? centroOperacion() : null;

  const nombreMarca = marca?.nombre_comercial || marca?.nombre_centro || "CRM Clínico Integral";

  const estiloMarca = {
    ...(TEMAS_FONDO[marca?.tema_fondo] || {}),
    ...(primario ? { "--primary": primario, "--ring": primario, "--sidebar-primary": primario } : {}),
    ...(secundario ? { "--gold": secundario } : {}),
  };

  const volverAlPanel = () => {
    salirDelCentro();
    invalidarCatalogo();
    navigate({ to: "/plataforma" });
  };

  return (
    <div className="min-h-screen bg-background lg:flex" style={estiloMarca}>
      <aside className="no-print hidden border-r border-border bg-card/80 backdrop-blur lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col bg-card shadow-2xl">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary"
              aria-label="Cerrar menú"
            >
              <X className="h-4 w-4" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {operacion && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-gold/40 bg-gold/10 px-4 py-2">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Viendo el CRM como usuario de {operacion.nombre || centro?.nombre || "el centro"} · solo datos de este centro
            </span>
            <button
              onClick={volverAlPanel}
              className="rounded-md border border-border bg-card px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-secondary"
            >
              Volver al panel
            </button>
          </div>
        )}

        <header className="no-print sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            {marca?.logo_url ? (
              <img src={marca.logo_url} alt={nombreMarca} className="h-7 w-7 rounded-md object-contain" />
            ) : (
              <BrandMark className="h-7 w-7" />
            )}
            <div>
              <p className="font-heading text-[12.5px] font-semibold leading-none">{nombreMarca}</p>
              <p className="text-[10px] text-muted-foreground">{centro?.nombre || (esPropietario ? "Plataforma" : "CRM clínico")}</p>
            </div>
          </div>
          <button
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
            className="rounded-lg border border-border p-2 text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
      <DrHelpWidget />
    </div>
  );
}