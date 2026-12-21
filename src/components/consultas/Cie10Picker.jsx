import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { TextInput } from "@/components/forms/FormField";
import { ChevronDown, Search } from "lucide-react";

const CIE10_BASE = [
  { id: "b1", codigo: "J00", descripcion: "Rinofaringitis aguda (resfriado común)", especialidad_sugerida: "Medicina General" },
  { id: "b2", codigo: "J06.9", descripcion: "Infección aguda de vías respiratorias superiores", especialidad_sugerida: "Medicina General" },
  { id: "b3", codigo: "J03.9", descripcion: "Amigdalitis aguda, no especificada", especialidad_sugerida: "Pediatría" },
  { id: "b4", codigo: "A09", descripcion: "Diarrea y gastroenteritis de presunto origen infeccioso", especialidad_sugerida: "Pediatría" },
  { id: "b5", codigo: "Z23", descripcion: "Necesidad de inmunización / control de vacunas", especialidad_sugerida: "Pediatría" },
  { id: "b6", codigo: "Z00.1", descripcion: "Control de salud de rutina del niño", especialidad_sugerida: "Pediatría" },
  { id: "b7", codigo: "I10", descripcion: "Hipertensión esencial (primaria)", especialidad_sugerida: "Cardiología" },
  { id: "b8", codigo: "I25.9", descripcion: "Enfermedad isquémica crónica del corazón", especialidad_sugerida: "Cardiología" },
  { id: "b9", codigo: "E11.9", descripcion: "Diabetes mellitus tipo 2, sin complicaciones", especialidad_sugerida: "Medicina General" },
  { id: "b10", codigo: "K29.7", descripcion: "Gastritis, no especificada", especialidad_sugerida: "Medicina General" },
  { id: "b11", codigo: "M54.5", descripcion: "Lumbago no especificado", especialidad_sugerida: "Traumatología" },
  { id: "b12", codigo: "N39.0", descripcion: "Infección de vías urinarias, sitio no especificado", especialidad_sugerida: "Medicina General" },
  { id: "b13", codigo: "Z34.9", descripcion: "Supervisión de embarazo normal", especialidad_sugerida: "Ginecología" },
  { id: "b14", codigo: "N76.0", descripcion: "Vaginitis aguda", especialidad_sugerida: "Ginecología" },
  { id: "b15", codigo: "L20.9", descripcion: "Dermatitis atópica, no especificada", especialidad_sugerida: "Dermatología" },
  { id: "b16", codigo: "L70.0", descripcion: "Acné vulgar", especialidad_sugerida: "Dermatología" },
  { id: "b17", codigo: "K02.9", descripcion: "Caries dental, no especificada", especialidad_sugerida: "Odontología" },
  { id: "b18", codigo: "K05.1", descripcion: "Gingivitis crónica", especialidad_sugerida: "Odontología" },
  { id: "b19", codigo: "R51", descripcion: "Cefalea", especialidad_sugerida: "Medicina General" },
  { id: "b20", codigo: "Z00.0", descripcion: "Examen médico general", especialidad_sugerida: "Medicina General" },
];

export default function Cie10Picker({ value, descripcion, onSelect }) {
  const [catalogo, setCatalogo] = useState(CIE10_BASE);
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    base44.entities.Cie10.list({ sort: "codigo", limit: 800 })
      .then((page) => {
        const dbItems = page?.items || [];
        const codigos = new Set(dbItems.map((i) => i.codigo));
        const merged = [...dbItems, ...CIE10_BASE.filter((b) => !codigos.has(b.codigo))];
        setCatalogo(merged);
      })
      .catch(() => {});
  }, []);

  const resultados = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!texto) return catalogo.slice(0, 20);
    return catalogo
      .filter(
        (c) =>
          String(c.codigo).toLowerCase().includes(texto) ||
          String(c.descripcion).toLowerCase().includes(texto) ||
          String(c.especialidad_sugerida || "").toLowerCase().includes(texto)
      )
      .slice(0, 20);
  }, [q, catalogo]);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <TextInput
          className="pl-9 pr-8"
          placeholder="Seleccionar o buscar diagnóstico CIE-10…"
          value={abierto ? q : value ? `${value} · ${descripcion || ""}` : descripcion || ""}
          onFocus={() => { setAbierto(true); setQ(""); }}
          onBlur={() => setTimeout(() => setAbierto(false), 180)}
          onChange={(e) => { setQ(e.target.value); setAbierto(true); }}
        />
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => { e.preventDefault(); setAbierto((v) => !v); }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
      {abierto && (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl">
          {resultados.length === 0 ? (
            <li className="px-3 py-2 text-[12px] text-muted-foreground">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect({ codigo: "CUSTOM", descripcion: q.trim() });
                  setAbierto(false);
                  setQ("");
                }}
                className="w-full text-left font-medium text-primary hover:underline"
              >
                Usar diagnóstico personalizado: “{q.trim()}”
              </button>
            </li>
          ) : (
            resultados.map((c) => (
              <li key={c.id || c.codigo}>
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
                  {c.especialidad_sugerida && (
                    <span className="shrink-0 text-[10px] text-muted-foreground">{c.especialidad_sugerida}</span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
