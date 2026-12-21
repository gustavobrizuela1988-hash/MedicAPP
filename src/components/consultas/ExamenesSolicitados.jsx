import { useState } from "react";
import { ChevronDown, FlaskConical, ScanLine } from "lucide-react";
import { TextArea } from "@/components/forms/FormField";
import { cn } from "@/lib/utils";

const PANELES = [
  {
    id: "laboratorio",
    label: "Laboratorio",
    icon: FlaskConical,
    grupos: [
      { titulo: "Hematología", items: ["Hemograma completo", "Velocidad de sedimentación", "Grupo sanguíneo y Rh", "TP / TPT"] },
      { titulo: "Química sanguínea", items: ["Glucosa en ayunas", "Urea", "Creatinina", "Ácido úrico", "Perfil lipídico", "TGO / TGP", "Bilirrubinas", "Electrolitos"] },
      { titulo: "Serología", items: ["VIH", "VDRL", "Hepatitis B", "Hepatitis C", "Prueba de embarazo"] },
      { titulo: "Orina y heces", items: ["Orina completa", "Urocultivo", "Heces directas", "Coprocultivo"] },
      { titulo: "Hormonas y cultivos", items: ["TSH", "T3 / T4", "Prolactina", "Cultivo con antibiograma"] },
    ],
  },
  {
    id: "imagenes",
    label: "Imágenes (RX / Eco)",
    icon: ScanLine,
    grupos: [
      { titulo: "Rayos X", items: ["Tórax PA", "Columna lumbosacra", "Rodilla", "Mano", "Pie", "Abdomen simple", "Senos paranasales"] },
      { titulo: "Ecografía", items: ["Abdominal", "Pelvica", "Obstétrica", "Renal", "Transvaginal", "Tiroides", "Partes blandas"] },
      { titulo: "Otros estudios", items: ["Tomografía simple", "Tomografía contrastada", "Resonancia magnética", "Mamografía", "EKG", "Eco Doppler"] },
    ],
  },
];

export default function ExamenesSolicitados({ value = "", onChange }) {
  const [abierto, setAbierto] = useState("laboratorio");

  const lista = String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const tiene = (nombre) => lista.includes(nombre);

  const alternar = (nombre) => {
    const siguiente = tiene(nombre) ? lista.filter((i) => i !== nombre) : [...lista, nombre];
    onChange(siguiente.join(", "));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {PANELES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setAbierto(abierto === p.id ? "" : p.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
              abierto === p.id
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border text-foreground/70 hover:bg-secondary"
            )}
          >
            <p.icon className="h-3.5 w-3.5" /> {p.label}
            <ChevronDown className={cn("h-3 w-3 transition-transform", abierto === p.id && "rotate-180")} />
          </button>
        ))}
      </div>

      {PANELES.filter((p) => p.id === abierto).map((p) => (
        <div key={p.id} className="max-h-64 overflow-y-auto rounded-xl border border-border bg-secondary/30 p-3">
          {p.grupos.map((g) => (
            <div key={g.titulo} className="mb-2.5 last:mb-0">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{g.titulo}</p>
              <div className="grid gap-1 sm:grid-cols-2">
                {g.items.map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-[11.5px] hover:bg-white/60"
                  >
                    <input
                      type="checkbox"
                      checked={tiene(item)}
                      onChange={() => alternar(item)}
                      className="h-3 w-3 accent-[hsl(var(--primary))]"
                    />
                    <span className={tiene(item) ? "font-semibold text-primary" : ""}>{item}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}

      <TextArea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Los exámenes marcados aparecen aquí; puede editarlos o agregar otros."
      />
    </div>
  );
}