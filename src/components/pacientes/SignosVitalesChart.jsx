import { ClientOnly } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function Chart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <LineChart data={data} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="hsl(186 18% 90%)" />
        <XAxis dataKey="fecha" tick={{ fontSize: 10, fill: "hsl(195 12% 45%)" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "hsl(195 12% 45%)" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(186 18% 88%)", fontSize: 12 }} />
        <Line type="monotone" dataKey="peso" name="Peso (kg)" stroke="hsl(184 62% 26%)" strokeWidth={2.2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="imc" name="IMC" stroke="hsl(38 52% 52%)" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 2.5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function SignosVitalesChart({ data }) {
  if (!data || data.length < 2) {
    return (
      <p className="py-8 text-center text-[12px] text-muted-foreground">
        Se necesitan al menos dos consultas con signos vitales para graficar la evolución.
      </p>
    );
  }
  return (
    <ClientOnly fallback={<div className="h-[210px] animate-pulse rounded-xl bg-secondary/60" />}>
      <Chart data={data} />
    </ClientOnly>
  );
}