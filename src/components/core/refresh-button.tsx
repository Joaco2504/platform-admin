"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AuroraButton } from "@/components/aurora/button";

export interface RefreshButtonProps {
  label?: string;
  loadingText?: string;
  className?: string;
}

export function RefreshButton({
  label = "Reintentar",
  loadingText = "Actualizando",
  className,
}: RefreshButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  return (
    <AuroraButton
      type="button"
      variant="secondary"
      size="md"
      leftIcon="refresh"
      loading={isPending}
      loadingText={loadingText}
      className={className}
      onClick={() => startTransition(() => router.refresh())}
    >
      {label}
    </AuroraButton>
  );
}
