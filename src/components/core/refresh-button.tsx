"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RefreshButtonProps {
  label?: string;
}

export function RefreshButton({ label = "Reintentar" }: RefreshButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw
        className={`size-3.5 ${isPending ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </Button>
  );
}
