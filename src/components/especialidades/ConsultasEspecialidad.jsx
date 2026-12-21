import { Link } from "@tanstack/react-router";
import { fmtFecha } from "@/lib/clinica";

export default function ConsultasEspecialidad({ consultas, total }) {
  return (
    <section className="surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13.5px] font-semibold">Últimas consultas</h2>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          {total} en total
        </span>
      </div>
      {consultas.length === 0 ? (
        <p className="mt-2 text-[11.5px] text-muted-foreground">Aún no hay consultas registradas en esta especialidad.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {consultas.map((c) => (
            <li key={c.id}>
              <Link
                to="/consultas/$consultaId"
                params={{ consultaId: c.id }}
                className="flex items-center justify-between gap-3 py-2 transition-colors hover:text-primary"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold">{c.paciente_nombre}</p>
                  <p className="truncate text-[10.5px] text-muted-foreground">
                    {c.id_consulta} · {c.medico_nombre || "Sin médico"}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] text-muted-foreground">{fmtFecha(c.fecha_consulta)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}