import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { TextInput } from "@/components/forms/FormField";
import { Search } from "lucide-react";

export default function Cie10Picker({ value, descripcion, onSelect }) {
  const [catalogo, setCatalogo] = useState([]);
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    base44.entities.Cie10.list({ sort: "codigo", limit: 800 }).then((page) => setCatalogo(page?.items || []));
  }, []);

  const resultados = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!texto) return [];
    return catalogo
      .filter(
        (c) =>
          String(c.codigo).toLowerCase().includes(texto) || String(c.descripcion).toLowerCase().includes(texto)
      )
      .slice(0, 8);
  }, [q, catalogo]);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <TextInput
          className="pl-9"
          placeholder="Buscar diagnóstico CIE-10 por código o descripción…"
          value={abierto ? q : value ? `${value} · ${descripcion || ""}` : ""}
          onFocus={() => { setAbierto(true); setQ(""); }}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {abierto && resultados.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl">
          {resultados.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onSelect(c); setAbierto(false); setQ(""); }}
                className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors hover:bg-secondary"
              >
                <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                  {c.codigo}
                </span>
                <span className="min-w-0 flex-1">{c.descripcion}</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">{c.especialidad_sugerida}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}