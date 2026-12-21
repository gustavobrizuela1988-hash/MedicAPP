import { ClientOnly } from "@tanstack/react-router";
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

function Chart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="hsl(186 18% 90%)" />
        <XAxis
          dataKey="especialidad"
          tick={{ fontSize: 10, fill: "hsl(195 12% 45%)" }}
          axisLine={false}
          tickLine={false}
          interval={0}
          angle={-18}
          textAnchor="end"
          height={52}
        />
        <YAxis tick={{ fontSize: 10, fill: "hsl(195 12% 45%)" }} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: "hsl(182 30% 95%)" }}
          contentStyle={{ borderRadius: 12, border: "1px solid hsl(186 18% 88%)", fontSize: 12 }}
        />
        <Bar dataKey="total" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={i === 0 ? "hsl(184 62% 22%)" : i % 2 === 0 ? "hsl(184 45% 40%)" : "hsl(38 52% 58%)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function ConsultasPorEspecialidad({ data }) {
  return (
    <div className="surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[14px] font-semibold">Consultas por especialidad</h2>
        <span className="text-[11px] text-muted-foreground">Mes en curso</span>
      </div>
      <ClientOnly fallback={<div className="h-[240px] animate-pulse rounded-xl bg-secondary/60" />}>
        <Chart data={data} />
      </ClientOnly>
    </div>
  );
}