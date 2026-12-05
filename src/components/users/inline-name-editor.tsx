"use client";

import * as React from "react";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateUserProfileNameAction } from "@/modules/core/actions/users";

interface InlineNameEditorProps {
  userId: string;
  initialName: string | null;
  onSuccess: (message: string) => void;
}

export function InlineNameEditor({
  userId,
  initialName,
  onSuccess,
}: InlineNameEditorProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(initialName ?? "");
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const displayName = initialName?.trim() || "Sin nombre";

  function openEditor() {
    setDraft(initialName ?? "");
    setInlineError(null);
    setIsEditing(true);
  }

  function cancelEdit() {
    if (isPending) return;
    setDraft(initialName ?? "");
    setInlineError(null);
    setIsEditing(false);
  }

  function saveName() {
    const trimmed = draft.trim();
    if (trimmed.length === 0) {
      setInlineError("Ingresá un nombre entre 1 y 60 caracteres.");
      return;
    }
    if (trimmed.length > 60) {
      setInlineError("El nombre no puede superar 60 caracteres.");
      return;
    }
    if (trimmed === (initialName ?? "").trim()) {
      setIsEditing(false);
      setInlineError(null);
      return;
    }

    setInlineError(null);
    startTransition(async () => {
      const result = await updateUserProfileNameAction({
        p_user_id: userId,
        p_full_name: trimmed,
      });

      if (!result.ok) {
        setInlineError(result.error);
        return;
      }

      setIsEditing(false);
      onSuccess(result.message);
    });
  }

  if (!isEditing) {
    return (
      <div className="group/name inline-flex min-w-0 items-center gap-1">
        <span className="truncate font-medium text-foreground">
          {displayName}
        </span>
        <button
          type="button"
          onClick={openEditor}
          aria-label={`Editar nombre de ${displayName}`}
          title="Editar nombre"
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-70 transition-colors hover:bg-muted hover:text-foreground group-hover/name:opacity-100 focus-visible:opacity-100"
        >
          <Pencil className="size-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              saveName();
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelEdit();
            }
          }}
          maxLength={60}
          autoFocus
          disabled={isPending}
          placeholder="Nombre completo"
          aria-label="Editar nombre completo"
          aria-invalid={Boolean(inlineError)}
          className="h-7 w-44 bg-background px-2 text-xs sm:w-52"
        />
        <Button
          type="button"
          size="icon-xs"
          disabled={isPending}
          aria-label="Guardar nombre"
          title="Guardar nombre"
          onClick={saveName}
        >
          {isPending ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Check className="size-3" />
          )}
        </Button>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          disabled={isPending}
          aria-label="Cancelar edición"
          title="Cancelar"
          onClick={cancelEdit}
        >
          <X className="size-3" />
        </Button>
      </div>
      {inlineError ? (
        <p className="text-[11px] text-destructive">{inlineError}</p>
      ) : null}
    </div>
  );
}
