import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, Field } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/ui/password-input";

export default function CambiarClaveDialog({ open, onOpenChange, targetUser, isSelf = true, onSaved }) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    if (nueva.length < 4) {
      setError("La nueva contraseña debe tener al menos 4 caracteres.");
      return;
    }
    if (nueva !== confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    try {
      if (isSelf) {
        const me = await base44.auth.me();
        if (me?.password && actual !== me.password) {
          setError("La contraseña actual no es correcta.");
          setBusy(false);
          return;
        }
        await base44.auth.updateMe({ password: nueva });
      } else if (targetUser?.id) {
        await base44.entities.User.update(targetUser.id, { password: nueva });
      }
      toast.success("Contraseña actualizada correctamente.");
      setActual("");
      setNueva("");
      setConfirmar("");
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "No se pudo actualizar la contraseña.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            {isSelf ? "Cambiar mi contraseña" : `Cambiar contraseña de ${targetUser?.full_name || targetUser?.email}`}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-3">
          {targetUser?.email && (
            <p className="rounded-lg bg-secondary/60 px-3 py-2 text-[12px] text-muted-foreground">
              Usuario: <strong className="text-foreground">{targetUser.email}</strong>
            </p>
          )}
          {isSelf && (
            <Field label="Contraseña actual">
              <PasswordInput
                value={actual}
                onChange={(e) => setActual(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>
          )}
          <Field label="Nueva contraseña">
            <PasswordInput
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              placeholder="Mínimo 4 caracteres"
              required
            />
          </Field>
          <Field label="Confirmar nueva contraseña">
            <PasswordInput
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Repita la nueva contraseña"
              required
            />
          </Field>
          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Guardando…" : "Guardar contraseña"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
