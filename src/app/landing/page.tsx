import type { Metadata } from "next";
import Link from "next/link";
import { AppIcon } from "@/components/aurora/app-icon";
import { ArchitectureDiagram } from "@/components/landing/architecture-diagram";
import { ConsolePreview } from "@/components/landing/console-preview";
import { ModulesLedger } from "@/components/landing/modules-ledger";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Platform Admin | Consola operativa del estudio",
  description:
    "Documentación operativa y acceso administrativo para gestionar aplicaciones, usuarios, campañas publicitarias, TaxiYa, Karrito y envíos push.",
  other: {
    "page-type": "software",
    "site-kind": "software",
  },
};

const ARCHITECTURE_PILLARS = [
  {
    title: "Aislamiento por aplicación",
    description:
      "Cada cliente móvil opera con su propio app_id y esquema de negocio mientras comparte identidad, localidades, publicidad y auditoría en core.",
    code: "core.apps + core.app_memberships",
  },
  {
    title: "Contrato RPC único para móviles",
    description:
      "Las aplicaciones reportan uso y reciben banners activos mediante funciones PostgreSQL acotadas sin exponer llaves administrativas.",
    code: "core.record_activity · core.get_active_banner",
  },
  {
    title: "Mantenimiento acotado sin fricción",
    description:
      "Verificación de versión mínima, modo mantenimiento configurable en JSON y depuración automática de tokens FCM vencidos.",
    code: "core.push_logs · core.sync_errors",
  },
];

const SECURITY_GUARANTEES = [
  {
    title: "Proxy y sesión obligatoria",
    detail:
      "Todas las rutas administrativas redirigen a ingreso salvo esta vista pública, /login y los endpoints explícitos de /api.",
  },
  {
    title: "Validación de rol en el servidor",
    detail:
      "Cada carga y Server Action ejecuta requireSuperadmin() con cache() por petición antes de consultar Supabase.",
  },
  {
    title: "Protección anti-autobloqueo",
    detail:
      "El operador autenticado no puede suspender su propia membresía ni banear su propia cuenta desde la interfaz ni desde acciones.",
  },
  {
    title: "Credenciales Firebase fuera del navegador",
    detail:
      "Las llaves privadas de cada proyecto FCM y los tokens de dispositivo permanecen exclusivamente en el servidor.",
  },
];

export default function LandingPage() {
  return (
    <div
      data-type="software"
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Ir al contenido principal
      </a>

      {/* Barra superior pública */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <Link
            href="/landing"
            className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg pr-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-2"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <AppIcon name="shieldCheck" size="sm" />
            </span>
            <span className="font-display text-sm font-extrabold tracking-tight text-foreground">
              Platform Admin
            </span>
          </Link>

          <nav
            aria-label="Secciones de la página"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              href="#arquitectura"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Arquitectura
            </a>
            <a
              href="#modulos"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Módulos
            </a>
            <a
              href="#seguridad"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Seguridad
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeToggle className="size-11 sm:size-9" />
            <Link
              href="/login"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] bg-primary px-3 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-[var(--duration-fast)] hover:bg-[color-mix(in_srgb,var(--primary)_88%,black)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-[0.98] sm:px-4 dark:hover:bg-[color-mix(in_srgb,var(--primary)_88%,white)]"
            >
              <AppIcon name="signIn" size="xs" />
              <span>Ingresar al panel</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="contenido-principal" className="flex-1">
        {/* Pantalla 1: Hero operativo + marco de consola interactivo */}
        <section
          aria-labelledby="hero-title"
          data-enter=""
          className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-7xl flex-col justify-center px-4 py-12 sm:px-6 lg:py-16"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
            <div className="space-y-6">
              <h1
                id="hero-title"
                className="font-display text-3xl font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-5xl sm:leading-[1.08]"
              >
                Consola operativa para las aplicaciones del estudio
              </h1>

              <p className="max-w-[58ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                Un esquema central <code className="font-mono text-sm text-foreground">core</code> en Supabase coordina
                TaxiYa, Karrito, usuarios, campañas publicitarias y envíos push multi-proyecto desde un único acceso superadmin.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-[var(--duration-fast)] hover:bg-[color-mix(in_srgb,var(--primary)_88%,black)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-[0.98] dark:hover:bg-[color-mix(in_srgb,var(--primary)_88%,white)]"
                >
                  <AppIcon name="signIn" size="sm" />
                  <span>Ingresar al panel</span>
                </Link>

                <a
                  href="#arquitectura"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Ver arquitectura</span>
                  <AppIcon name="chevronRight" size="xs" />
                </a>
              </div>

              <dl className="grid grid-cols-2 divide-x divide-border border-t border-border pt-5 sm:max-w-md">
                <div className="pr-4">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Aplicaciones conectadas
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                    TaxiYa · Karrito
                  </dd>
                </div>
                <div className="pl-4">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Visualización y trazabilidad
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                    Apache ECharts · Zod
                  </dd>
                </div>
              </dl>
            </div>

            <ConsolePreview />
          </div>
        </section>

        {/* Pantalla 2: Arquitectura compartida */}
        <section
          id="arquitectura"
          aria-labelledby="arquitectura-title"
          className="border-y border-border bg-secondary/35 py-16 lg:py-24"
        >
          <div className="mx-auto grid w-full max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <div className="space-y-6">
              <div className="space-y-3">
                <h2
                  id="arquitectura-title"
                  className="font-display text-2xl font-extrabold tracking-[-0.025em] text-balance text-foreground sm:text-4xl"
                >
                  Esquema central compartido y reglas de dominio separadas
                </h2>
                <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                  La infraestructura evita duplicar usuarios, localidades o sistemas de avisos entre productos sin mezclar la lógica propia de cada aplicación.
                </p>
              </div>

              <ul className="divide-y divide-border border-y border-border">
                {ARCHITECTURE_PILLARS.map((pillar) => (
                  <li key={pillar.title} className="space-y-1.5 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-foreground">
                        {pillar.title}
                      </h3>
                      <code className="font-mono text-[11px] text-primary">
                        {pillar.code}
                      </code>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <ArchitectureDiagram />
          </div>
        </section>

        {/* Pantalla 3: Inventario de módulos */}
        <section
          id="modulos"
          aria-labelledby="modulos-title"
          className="mx-auto w-full max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2.5">
              <h2
                id="modulos-title"
                className="font-display text-2xl font-extrabold tracking-[-0.025em] text-balance text-foreground sm:text-4xl"
              >
                Módulos operativos del panel
              </h2>
              <p className="max-w-[64ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                Cada sección consulta directamente PostgreSQL en Supabase y ejecuta mutaciones tipadas con validación de superadministrador.
              </p>
            </div>

            <Link
              href="/login"
              className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Abrir consola</span>
              <AppIcon name="externalLink" size="xs" />
            </Link>
          </div>

          <ModulesLedger />
        </section>

        {/* Pantalla 4: Seguridad, control de acceso y cierre contrastado */}
        <section
          id="seguridad"
          aria-labelledby="seguridad-title"
          className="border-t border-[#273338] bg-[#11191A] py-16 text-[#F1F5F4] lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl space-y-12 px-4 sm:px-6">
            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
              <div className="space-y-4">
                <h2
                  id="seguridad-title"
                  className="font-display text-2xl font-extrabold tracking-[-0.025em] text-balance text-[#F1F5F4] sm:text-4xl"
                >
                  Seguridad y control de sesión en cada operación
                </h2>
                <p className="max-w-[56ch] text-sm leading-relaxed text-[#A3B3B7] sm:text-base">
                  La consola opera exclusivamente con cuentas marcadas en{" "}
                  <code className="font-mono text-xs text-[#F1F5F4]">
                    core.profiles.is_superadmin
                  </code>{" "}
                  y protege toda escritura administrativa en servidor.
                </p>

                <div className="pt-2">
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2BB8A8] px-5 text-sm font-semibold text-[#081414] transition-transform duration-[var(--duration-fast)] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2BB8A8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#11191A] motion-safe:active:scale-[0.98]"
                  >
                    <AppIcon name="signIn" size="sm" />
                    <span>Ingresar al panel</span>
                  </Link>
                </div>
              </div>

              <dl className="divide-y divide-[#273338] border-y border-[#273338]">
                {SECURITY_GUARANTEES.map((item) => (
                  <div
                    key={item.title}
                    className="grid gap-1.5 py-4 sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-4"
                  >
                    <dt className="font-display text-sm font-bold text-[#F1F5F4]">
                      {item.title}
                    </dt>
                    <dd className="text-sm leading-relaxed text-[#A3B3B7]">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      {/* Pie único con atribución Flaticon obligatoria */}
      <footer className="border-t border-[#273338] bg-[#0D1214] text-[#A3B3B7]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-display font-bold text-[#F1F5F4]">
              Platform Admin
            </span>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center transition-colors hover:text-[#F1F5F4] sm:min-h-0"
            >
              Ingresar al panel
            </Link>
            <a
              href="#arquitectura"
              className="inline-flex min-h-11 items-center transition-colors hover:text-[#F1F5F4] sm:min-h-0"
            >
              Arquitectura
            </a>
            <a
              href="#modulos"
              className="inline-flex min-h-11 items-center transition-colors hover:text-[#F1F5F4] sm:min-h-0"
            >
              Módulos
            </a>
          </div>

          <a
            href="https://www.flaticon.com/uicons"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-[#F1F5F4] hover:underline underline-offset-3 sm:min-h-0"
          >
            <span>Íconos por Flaticon</span>
            <AppIcon name="externalLink" size="xs" />
          </a>
        </div>
      </footer>
    </div>
  );
}
