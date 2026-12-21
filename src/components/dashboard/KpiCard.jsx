import { cn } from "@/lib/utils";

const TONES = {
  teal: "text-primary",
  gold: "text-[hsl(var(--gold))]",
  red: "text-destructive",
};

const CHIPS = {
  teal: "bg-secondary text-primary",
  gold: "bg-gold-soft text-[hsl(var(--gold))]",
  red: "bg-destructive/10 text-destructive",
};

export default function KpiCard({ label, value, hint, tone = "teal", icon: Icon }) {
  return (
    <div className="surface group p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(15,42,45,0.5)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("rounded-lg p-1.5", CHIPS[tone])}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <p className={cn("mt-3 font-display text-[32px] font-semibold leading-none", TONES[tone])}>{value}</p>
      {hint && <p className="mt-2 text-[11.5px] text-muted-foreground">{hint}</p>}
    </div>
  );
}