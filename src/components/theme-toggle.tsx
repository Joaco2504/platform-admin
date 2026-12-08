"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { IconButton } from "@/components/aurora/icon-button";

const emptySubscribe = () => () => {};

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";

  return (
    <IconButton
      icon={isDark ? "sun" : "moon"}
      variant="secondary"
      size="md"
      label={label}
      tooltip={label}
      className={className}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    />
  );
}
