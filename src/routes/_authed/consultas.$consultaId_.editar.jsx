import { createFileRoute } from "@tanstack/react-router";
import ConsultaForm from "@/components/consultas/ConsultaForm";

export const Route = createFileRoute("/_authed/consultas/$consultaId_/editar")({ component: EditarConsulta });

function EditarConsulta() {
  const { consultaId } = Route.useParams();
  return <ConsultaForm consultaId={consultaId} />;
}