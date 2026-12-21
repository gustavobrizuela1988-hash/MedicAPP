import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AlergiaBanner({ alergias, compact = false, className }) {
  if (!alergias || !String(alergias).trim()) return null;
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/[0.06] text-destructive",
        compact ? "px-3 py-2" : "px-4 py-3",
        className
      )}
    >
      <AlertTriangle className={cn("shrink-0", compact ? "mt-0.5 h-3.5 w-3.5" : "mt-0.5 h-4 w-4")} />
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em]">Alergias críticas</p>
        <p className={cn("font-semibold leading-snug", compact ? "text-[12px]" : "text-[13px]")}>{alergias}</p>
      </div>
    </div>
  );
}