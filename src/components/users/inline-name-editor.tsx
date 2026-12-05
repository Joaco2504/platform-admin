"use client";

import * as React from "react";
import { cn } from "cn";
import { IconButton } from "@/components/aurora/icon-button";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { updateUserProfileNameAction } from "@/modules/core/actions/users";

export interface InlineNameEditorProps {
  userId: string;
  initialName: string | null;
  isEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  showTriggerButton?: boolean;
  nameClassName?: string;
  inputClassName?: string;
  onSuccess?: (message: string) => void;
}

function InlineNameEditInput({
  userId,
  initialName,
  inputClassName,
  onClose,
  onSuccess,
}: {
  userId: string;
  initialName: string | null;
  inputClassName?: string;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}) {
  const [draft, setDraft] = React.useState(initialName ?? "");
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function cancelEdit() {
    if (isPending) {
      return;
    }
    onClose();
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
      onClose();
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
        notifyError("No se pudo guardar el nombre", {
          description: result.error,
        });
        return;
      }

      onClose();
      notifySuccess(result.message);
      onSuccess?.(result.message);
    });
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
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
          className={cn(
            "h-8 w-44 rounded-lg border bg-card px-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-50 sm:w-52",
            inlineError ? "border-[var(--aurora-error)]" : "border-border",
            inputClassName
          )}
        />
        <IconButton
          icon="check"
          size="sm"
          variant="primary"
          loading={isPending}
          label="Guardar nombre"
          tooltip="Guardar"
          onClick={saveName}
          className="size-7 rounded-lg"
        />
        <IconButton
          icon="close"
          size="sm"
          variant="ghost"
          disabled={isPending}
          label="Cancelar edición"
          tooltip="Cancelar"
          onClick={cancelEdit}
          className="size-7 rounded-lg"
        />
      </div>
      {inlineError ? (
        <p className="text-[11px] font-medium text-[var(--aurora-error)]">
          {inlineError}
        </p>
      ) : null}
    </div>
  );
}

export function InlineNameEditor({
  userId,
  initialName,
  isEditing: controlledEditing,
  onEditingChange,
  showTriggerButton = true,
  nameClassName,
  inputClassName,
  onSuccess,
}: InlineNameEditorProps) {
  const [internalEditing, setInternalEditing] = React.useState(false);
  const isControlled = typeof controlledEditing === "boolean";
  const isEditing = isControlled ? controlledEditing : internalEditing;

  const setEditing = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalEditing(next);
      }
      onEditingChange?.(next);
    },
    [isControlled, onEditingChange]
  );

  const displayName = initialName?.trim() || "Sin nombre";

  if (!isEditing) {
    return (
      <div className="group/name inline-flex min-w-0 items-center gap-1">
        <span
          className={cn(
            "truncate font-semibold text-foreground",
            nameClassName
          )}
        >
          {displayName}
        </span>
        {showTriggerButton ? (
          <IconButton
            icon="edit"
            size="sm"
            variant="ghost"
            label={`Editar nombre de ${displayName}`}
            tooltip="Editar nombre"
            onClick={() => setEditing(true)}
            className="size-6 rounded-md opacity-70 group-hover/name:opacity-100 focus-visible:opacity-100"
          />
        ) : null}
      </div>
    );
  }

  return (
    <InlineNameEditInput
      key={`${userId}-${initialName ?? ""}`}
      userId={userId}
      initialName={initialName}
      inputClassName={inputClassName}
      onClose={() => setEditing(false)}
      onSuccess={onSuccess}
    />
  );
}
