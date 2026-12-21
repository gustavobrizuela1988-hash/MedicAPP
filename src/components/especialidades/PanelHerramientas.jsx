import CalculadoraDosis from "@/components/especialidades/CalculadoraDosis";
import CalculadoraGestacion from "@/components/especialidades/CalculadoraGestacion";
import CalculadoraAntropometria from "@/components/especialidades/CalculadoraAntropometria";
import { herramientasDe } from "@/lib/herramientasEspecialidad";

const COMPONENTES = {
  dosis: CalculadoraDosis,
  gestacion: CalculadoraGestacion,
  antropometria: CalculadoraAntropometria,
};

export default function PanelHerramientas({ especialidad }) {
  const herramientas = herramientasDe(especialidad?.nombre);

  return (
    <section>
      <h2 className="text-[14px] font-semibold">Herramientas clínicas</h2>
      <p className="mb-3 mt-0.5 text-[11.5px] text-muted-foreground">
        Cálculos propios de {especialidad?.nombre || "la especialidad"}, siempre a mano.
      </p>
      <div className="grid gap-3 xl:grid-cols-2">
        {herramientas.map((id) => {
          const Componente = COMPONENTES[id];
          return Componente ? <Componente key={id} /> : null;
        })}
      </div>
    </section>
  );
}