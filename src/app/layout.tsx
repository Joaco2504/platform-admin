import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@flaticon/flaticon-uicons/css/regular/rounded.css";
import { AuroraToaster } from "@/components/aurora/toast-notification";
import { AuroraTooltipProvider } from "@/components/aurora/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Panel maestro | Platform Admin",
  description:
    "Panel operativo para administrar aplicaciones, usuarios y publicidad del estudio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuroraTooltipProvider>
            {children}
            <AuroraToaster />
          </AuroraTooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
