# Memory — Estado vivo de `platform-admin`

Última actualización: 2026-12-05

## Propósito del proyecto
Panel web maestro para administrar usuarios, publicidad multi-aplicación, métricas y módulos específicos de todas las aplicaciones del estudio. Reemplazará a los paneles individuales de TaxiYa y Karrito tras 14 días de operación en paralelo.

## Repositorio y despliegue
- Repositorio GitHub: `https://github.com/Joaco2504/platform-admin` (rama principal: `main`).
- Stack: Next.js 16.5.0 (App Router, Turbopack, TypeScript), Tailwind CSS v4, shadcn/ui (`base-nova`), Supabase (proyecto único con esquemas separados) y despliegue en Vercel.

## Arquitectura de base de datos (Supabase)
- Esquemas expuestos: `core`, `taxiya`, `karrito`, `public`.
- Bucket público de banners globales: `core_public`.
- Aplicaciones registradas en `core.apps`: `taxiya_pasajeros`, `taxiya_conductores`, `karrito`.
- Localidades iniciales en `core.localities`: `andalgala`, `belen` (Catamarca, Argentina).
- Tablas existentes en `core`:
  - `apps`, `localities`, `profiles`, `app_memberships`, `user_activity_daily`, `ad_packages`, `advertisers`, `ad_campaigns`, `ad_campaign_targets`, `ad_metrics_daily`, `device_tokens`, `sync_errors`.
- Funciones RPC existentes en `core`:
  - `is_superadmin`, `record_activity`, `get_active_banner`, `track_ad_event`, `get_dashboard_metrics`, `get_activity_series`, `get_app_breakdown`, `get_ads_report`, `admin_set_user_status`, `admin_set_subscription`.

## Reglas de negocio y equivalencias
- Equivalencias de planes:
  - En `core`: `free`, `no_ads`, `premium`.
  - En `karrito.users_profile.plan_tier`: `free`, `basic_2usd`, `pro_3usd` (equivalentes respectivamente).
  - En `taxiya.profiles`: mismos nombres que `core` (`free`, `no_ads`, `premium`).
- Reglas inamovibles de TaxiYa:
  - Sin cálculo de tarifas.
  - Sin cobro de viajes dentro de la app.
  - Sin comisiones por viaje.

## Paleta visual base
- Modo claro:
  - Fondo: `#F8FAFC`
  - Tarjetas: `#FFFFFF`
  - Borde: `#E2E8F0`
  - Primario: `#F59E0B`
  - Secundario: `#0284C7`
  - Texto: `#0F172A` (principal) / `#475569` (secundario)
- Modo oscuro:
  - Fondo: `#0B0F19`
  - Tarjetas: `#151C2C`
  - Borde: `#263147`
  - Primario: `#FBBF24`
  - Secundario: `#38BDF8`
  - Texto: `#F1F5F9` (principal) / `#94A3B8` (secundario)

## Skills instaladas en `.agents/skills`
- `find-skills`
  - Repositorio GitHub: `https://github.com/vercel-labs/skills`
  - Web oficial: `https://skills.sh/`
  - Ruta local: `.agents/skills/find-skills`
- `impeccable` (subordinada a `shadcn/ui` y a la paleta del proyecto)
  - Repositorio GitHub: `https://github.com/pbakaus/impeccable`
  - Web oficial: `https://impeccable.style`
  - Ruta local: `.agents/skills/impeccable`
- `vercel-react-best-practices`
  - Repositorio GitHub: `https://github.com/vercel-labs/agent-skills`
  - Web oficial: `https://vercel.com`
  - Ruta local: `.agents/skills/vercel-react-best-practices`
- `supabase-postgres-best-practices`
  - Repositorio GitHub: `https://github.com/supabase/agent-skills`
  - Web oficial: `https://supabase.com`
  - Ruta local: `.agents/skills/supabase-postgres-best-practices`

## Dependencias instaladas (costo cero / código abierto)
- Runtime: `next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1`, `@supabase/supabase-js`, `@supabase/ssr`, `recharts`, `@tanstack/react-table`, `zod`, `react-hook-form`, `@hookform/resolvers`, `lucide-react`, `browser-image-compression`, `next-themes`, `geist`, `server-only`, `@base-ui/react`, `class-variance-authority`, `cn`.
- UI (`shadcn/ui`, estilo `base-nova`): `alert`, `badge`, `button`, `card`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`.

## Estructura creada en Fase 0 (2026-12-05)
- `.agents/`: `soul.md`, `memory.md`, `guia-redaccion-interfaz-anti-ia.md` (sección 0 completa), `skills/`.
- Raíz: `.env.example`, `.gitignore` (ignora `.env*` excepto `.env.example`), `components.json`, `eslint.config.mjs`, `next.config.ts`, `tsconfig.json`, `skills-lock.json`.
- `src/lib/supabase/`: `env.ts`, `client.ts`, `server.ts` (helpers por esquema `core`, `taxiya`, `karrito`, `public`), `admin.ts` (marcado `server-only`, exige sesión validada por `requireSuperadmin()`).
- `src/lib/auth/require-superadmin.ts`: valida usuario con `supabase.auth.getUser()` y comprueba `is_superadmin = true` en `core.profiles` (redirige a `/login` en páginas o lanza `SuperadminAuthError` en Server Actions y Route Handlers).
- `src/proxy.ts`: refresco de sesión `@supabase/ssr` en Next.js 16.
- `src/modules/core/`: `types.ts`, `constants.ts`, `queries.ts`.
- `src/modules/taxiya/`: `constants.ts`.
- `src/modules/karrito/`: `constants.ts`.
- `src/components/`: `theme-provider.tsx`, `theme-toggle.tsx`, `auth/login-form.tsx`, `layout/admin-shell.tsx`, `layout/app-scope-selector.tsx`, `core/refresh-button.tsx`, `core/phase-placeholder.tsx`, `ui/*`.
- `src/app/`:
  - `layout.tsx`, `globals.css` (paleta clara/oscura).
  - `login/page.tsx`, `login/actions.ts`.
  - `(protected)/layout.tsx`, `(protected)/page.tsx` (confirma sesión superadmin y consulta `core.apps`).
  - Rutas protegidas base: `/aplicaciones`, `/usuarios`, `/publicidad`, `/localidades`, `/errores-sincronizacion`.

## Hoja de ruta por fases
- Fase 0 (completada el 2026-12-05): base del proyecto, skills, documentación en `.agents`, autenticación de superadmin, layout protegido y verificación de `core.apps`.
- Fase 1: métricas globales, gestión de aplicaciones, localidades y registro de `sync_errors`.
- Fase 2: gestión de usuarios, suspensiones y planes.
- Fase 3: publicidad multi-aplicación, compresión WebP menor a 80 KB y reportes para WhatsApp.
- Fase 4: módulos específicos de TaxiYa, Karrito y notificaciones push FCM.
- Fase 5: 14 días de operación en paralelo y baja de los paneles individuales anteriores.
