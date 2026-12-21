export default function PlantillaCampos({ campos }) {
  return (
    <section className="surface p-4">
      <h2 className="text-[13.5px] font-semibold">Campos clínicos</h2>
      <p className="mt-0.5 text-[11px] text-muted-foreground">Aparecen en cada consulta de esta especialidad.</p>
      {campos.length === 0 ? (
        <p className="mt-3 text-[11.5px] text-muted-foreground">Solo campos base del CRM.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {campos.map((c) => (
            <li key={c.clave} className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="truncate font-medium">{c.etiqueta}</span>
              <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                {c.tipo}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}