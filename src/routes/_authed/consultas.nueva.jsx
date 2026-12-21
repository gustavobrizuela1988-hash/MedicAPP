import { createFileRoute } from "@tanstack/react-router";
import ConsultaForm from "@/components/consultas/ConsultaForm";

export const Route = createFileRoute("/_authed/consultas/nueva")({
  validateSearch: (search) => ({ paciente: search.paciente }),
  component: NuevaConsulta,
});

function NuevaConsulta() {
  const { paciente } = Route.useSearch();
  return <ConsultaForm pacienteId={paciente} />;
}