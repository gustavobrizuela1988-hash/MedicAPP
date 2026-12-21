import { cn } from "@/lib/utils";

export const inputCls =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-[13px] text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-2 focus:ring-primary/10";

export function Field({ label, hint, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <label className="field-label block">{label}</label>}
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function TextInput({ className, ...props }) {
  return <input className={cn(inputCls, className)} {...props} />;
}

export function TextArea({ className, rows = 3, ...props }) {
  return <textarea rows={rows} className={cn(inputCls, "resize-y leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn(inputCls, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Button({ variant = "primary", className, ...props }) {
  const variants = {
    primary: "bg-primary text-primary-foreground hover:opacity-90",
    outline: "border border-border bg-card text-foreground hover:bg-secondary",
    ghost: "text-muted-foreground hover:bg-secondary hover:text-foreground",
    gold: "bg-[hsl(var(--gold))] text-white hover:opacity-90",
    danger: "bg-destructive text-destructive-foreground hover:opacity-90",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[14px] font-semibold">{children}</h2>
      {action}
    </div>
  );
}