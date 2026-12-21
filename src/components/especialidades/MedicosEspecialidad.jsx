export default function MedicosEspecialidad({ medicos }) {
  return (
    <section className="surface p-4">
      <h2 className="text-[13.5px] font-semibold">Médicos de la especialidad</h2>
      {medicos.length === 0 ? (
        <p className="mt-2 text-[11.5px] text-muted-foreground">Ningún médico tiene esta especialidad asignada.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {medicos.map((m) => (
            <li key={m.id} className="border-b border-border pb-2 last:border-0 last:pb-0">
              <p className="text-[12px] font-semibold">{m.nombre_completo}</p>
              <p className="text-[10.5px] text-muted-foreground">
                {m.colegiatura_mpps ? `MPPS ${m.colegiatura_mpps}` : "Sin colegiatura"}
                {m.horario ? ` · ${m.horario}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}