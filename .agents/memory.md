# Memory — Estado vivo de `platform-admin`

Última actualización: 2026-12-05

## Propósito del proyecto
Panel web maestro para administrar usuarios, publicidad multi-aplicación, métricas y módulos específicos de todas las aplicaciones del estudio. Reemplazará a los paneles individuales de TaxiYa y Karrito tras 14 días de operación en paralelo.

## Repositorio y despliegue
- Repositorio GitHub: `https://github.com/Joaco2504/platform-admin` (rama principal: `main`).
- Configuración Git local: `http.sslBackend = openssl` (resuelve error `schannel: SEC_E_UNTRUSTED_ROOT` en Windows).
- Stack: Next.js 16.5.0 (App Router, Turbopack, TypeScript, Cache Components), Tailwind CSS v4, shadcn/ui (`base-nova`), Supabase (proyecto único `jblsngzlpstojzwsdchb` con esquemas separados) y despliegue en Vercel.

## Arquitectura de base de datos (Supabase)
- Esquemas expuestos en Data API: `public`, `storage`, `graphql_public`, `core`, `taxiya`, `karrito`.
- Bucket público de banners globales: `core_public`.
- Aplicaciones registradas en `core.apps`: `taxiya_pasajeros`, `taxiya_conductores`, `karrito`.
  - Columnas confirmadas: `id`, `name`, `package_name`, `schema_name`, `status` (`active` | `maintenance` | `disabled`), `min_version`, `maintenance_message`, `config`, `created_at`, `updated_at`.
- Localidades iniciales en `core.localities`: `andalgala`, `belen` (Catamarca, `AR`).
  - Columnas confirmadas: `id`, `name`, `province`, `country`, `is_active`, `created_at`.
- Tablas existentes en `core`:
  - `apps`, `localities`, `profiles`, `app_memberships`, `user_activity_daily`, `ad_packages`, `advertisers`, `ad_campaigns`, `ad_campaign_targets`, `ad_metrics_daily`, `device_tokens`, `sync_errors`.
- Funciones RPC existentes en `core`:
  - `is_superadmin`, `record_activity`, `get_active_banner`, `track_ad_event`, `get_dashboard_metrics`, `get_activity_series`, `get_app_breakdown`, `get_ads_report`, `admin_set_user_status`, `admin_set_subscription`.
- Columnas confirmadas en tablas de usuarios de `core`:
  - `core.profiles`: `id`, `email`, `phone`, `full_name`, `avatar_url`, `default_locality_id`, `is_superadmin`, `global_status` (`active` | `banned`), `created_at`, `updated_at`.
  - `core.app_memberships`: `id`, `user_id`, `app_id`, `role` (`user` | `admin` | `driver` | `passenger`), `status` (`active` | `suspended` | `pending_verification`), `subscription_tier` (`free` | `no_ads` | `premium`), `subscription_expires_at`, `last_seen_at`, `last_app_version`, `created_at`, `updated_at`.
  - `core.user_activity_daily`: `user_id`, `app_id`, `activity_date`, `locality_id`, `app_version`, `sessions_count`, `first_seen_at`, `last_seen_at`.
  - `core.device_tokens`: `id`, `user_id`, `app_id`, `fcm_token` (nunca expuesto en cliente), `platform`, `updated_at`.
- Formas confirmadas de los RPC de Fase 1 y Fase 2:
  - `get_dashboard_metrics(p_app_id)`: objeto JSON `{ date_ar, app_filter, active_last_1h, dau, wau, mau, stickiness_pct, retention_7d_pct, cross_app_users, ads_30d: { impressions, clicks, ctr_pct, active_revenue_usd, expiring_in_5_days } }`.
  - `get_activity_series(p_days, p_app_id)`: arreglo de `{ activity_date, active_users, total_sessions }`.
  - `get_app_breakdown(p_days, p_app_id)`: `{ by_version: [{ app_version, users }], by_locality: [{ locality_id, users }], by_tier: [{ subscription_tier, users }] }`.
  - `admin_set_user_status(p_user_id, p_status, p_app_id)`: aplica estado global (`active` | `banned` con `p_app_id = null`) o por aplicación (`active` | `suspended` | `pending_verification` con `p_app_id`).
  - `admin_set_subscription(p_user_id, p_app_id, p_tier, p_expires_at)`: asigna plan (`free` | `no_ads` | `premium`) y vencimiento opcional (`null` para `free`).

## Reglas de negocio y equivalencias
- Equivalencias de planes:
  - En `core`: `free`, `no_ads`, `premium`.
  - En `karrito.users_profile.plan_tier`: `free`, `basic_2usd`, `pro_3usd` (equivalentes respectivamente).
  - En `taxiya.profiles`: mismos nombres que `core` (`free`, `no_ads`, `premium`).
- Reglas inamovibles de TaxiYa:
  - Sin cálculo de tarifas.
  - Sin cobro de viajes dentro de la app.
  - Sin comisiones por viaje.
- Localidades en `core.localities`: solo baja lógica (`is_active = false`), nunca borrado físico para preservar referencias históricas en `core.profiles` y `core.user_activity_daily`.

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
- Runtime: `next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1`, `@supabase/supabase-js`, `@supabase/ssr`, `recharts`, `@tanstack/react-table` (v9 `useTable` + `tableFeatures`), `zod`, `react-hook-form`, `@hookform/resolvers`, `lucide-react`, `browser-image-compression`, `next-themes`, `geist`, `server-only`, `@base-ui/react`, `class-variance-authority`, `cn`.
- UI (`shadcn/ui`, estilo `base-nova`): `alert`, `alert-dialog`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`, `switch`, `table`, `textarea`.

## Estructura y decisiones implementadas

### Fase 0 (completada el 2026-12-05)
- `.agents/`: `soul.md`, `memory.md`, `guia-redaccion-interfaz-anti-ia.md` (sección 0 completa), `skills/`.
- Seguridad base: `src/lib/supabase/{env,client,server,admin}.ts`, `src/lib/auth/require-superadmin.ts`, `src/proxy.ts`, `/login` y layout protegido `(protected)/layout.tsx`.
- `.env.example` y `.gitignore` protegiendo `.env.local` y `.env*.local`.

### Fase 1 (completada el 2026-12-05)
- **Selector dinámico de aplicaciones:** `src/app/(protected)/layout.tsx` carga `core.apps` ordenadas por nombre vía `getAppSelectorOptions(session)` y alimenta `src/components/layout/app-scope-selector.tsx` (`Todas las aplicaciones` como opción por defecto `"all"` omitiendo `?app=`, y cada `id` real persistido en `?app=<id>`).
- **Capa de datos y validación (`src/modules/core/`):**
  - `types.ts`: tipos de `CoreApp`, `CoreLocality`, `CoreSyncError`, `DashboardMetrics`, `ActivitySeriesPoint`, `AppBreakdown`, `ActionResult`.
  - `formatters.ts`: fechas en zona horaria Argentina (`America/Argentina/Buenos_Aires`), números/porcentajes/USD en `es-AR` y `slugifyIdentifier`.
  - `schemas.ts`: esquemas Zod compartidos para formularios y Server Actions (slug `^[a-z0-9_]+$`, semver simple `1.0.0`, JSON objeto válido para `config`).
  - `queries.ts`: consultas de servidor detrás de `SuperadminSession` y `createSupabaseAdminClient` (`getAppSelectorOptions`, `getDashboardBundle`, `getCoreApps`, `getCoreLocalities`, `getSyncErrors`).
- **Server Actions protegidas (`src/modules/core/actions/`):** todas validan `requireSuperadminOrThrow()`, usan `createSupabaseAdminClient(session, "core")` y llaman `revalidatePath`:
  - `apps.ts`: `createAppAction`, `updateAppAction`, `changeAppStatusAction` (revalida `("/", "layout")` para refrescar el selector superior).
  - `localities.ts`: `createLocalityAction`, `updateLocalityAction`, `toggleLocalityStatusAction` (sin borrado físico).
  - `sync-errors.ts`: `deleteSyncErrorAction`, `purgeOldSyncErrorsAction` (elimina registros con más de 7 días).
- **Vistas y componentes:**
  - `/` (`src/app/(protected)/page.tsx` + `src/components/dashboard/{days-range-selector,activity-chart,breakdown-card}.tsx`): 7 tarjetas de uso, bloque de publicidad 30d con alerta si `expiring_in_5_days > 0`, gráfico `recharts` (`active_users` y `total_sessions`) con variables CSS claro/oscuro, y 3 desgloses (`by_version`, `by_locality`, `by_tier`).
  - `/aplicaciones` (`src/app/(protected)/aplicaciones/page.tsx` + `src/components/apps/{apps-manager,app-form-dialog}.tsx`): tabla TanStack Table v9, alta/edición con `id` solo lectura al editar, y cambio rápido de estado con confirmación explícita para `maintenance` y `disabled`.
  - `/localidades` (`src/app/(protected)/localidades/page.tsx` + `src/components/localities/{localities-manager,locality-form-dialog}.tsx`): tabla TanStack Table v9, alta con autogeneración de slug editable, edición y activación/desactivación con confirmación.
  - `/errores-sincronizacion` (`src/app/(protected)/errores-sincronizacion/page.tsx` + `src/components/sync-errors/sync-errors-manager.tsx`): últimos 100 registros paginados (20 por página) con TanStack Table v9, filtro `?schema=` (`Todos`, `auth`, `karrito`, `taxiya`, `core`), visor de `payload` JSON con copia y confirmaciones destructivas para eliminar uno o purgar anteriores a 7 días.

### Fase 2 (completada el 2026-12-05)
- **Consultas de usuarios (`src/modules/core/users-queries.ts`):**
  - `getUsersList(session, filters)`: cruza `core.profiles`, `core.app_memberships`, `core.localities` y `core.apps` con filtros por `?app=`, `?q=` (nombre, correo o teléfono), `?global=`, `?status=`, `?tier=`, `?cross=1` y paginación en servidor de 25 filas (`?page=`), calculando totales de resumen (`totalCount`, `bannedCount`, `crossAppCount`).
  - `getUserDetail(session, userId)`: consulta el perfil completo, membresías, aplicaciones disponibles en `core.apps`, últimos 15 registros de `core.user_activity_daily` y resumen agrupado de `core.device_tokens` por aplicación y plataforma (sin seleccionar ni exponer `fcm_token`).
- **Server Actions de usuarios (`src/modules/core/actions/users.ts`):** protegidas con `requireSuperadminOrThrow()`, esquemas Zod (`setUserStatusSchema`, `setUserSubscriptionSchema`) y cliente admin:
  - `setUserStatusAction`: invoca `core.admin_set_user_status(p_user_id, p_status, p_app_id)`. Incluye protección anti-autobloqueo en servidor que rechaza cualquier estado distinto de `active` cuando `p_user_id === session.userId`. Revalida `/usuarios`, `/usuarios/[id]` y `/`.
  - `setUserSubscriptionAction`: invoca `core.admin_set_subscription(p_user_id, p_app_id, p_tier, p_expires_at)` enviando `null` cuando el plan es `free` y validando que `p_app_id` exista en `core.apps`. Revalida `/usuarios`, `/usuarios/[id]` y `/`.
- **Vistas y componentes de usuarios:**
  - `/usuarios` (`src/app/(protected)/usuarios/page.tsx` + `src/components/users/{users-filters-bar,users-table,user-status-badges}.tsx`): 3 tarjetas de resumen, barra de filtros con interruptor multi-aplicación (`?cross=1`), tabla TanStack Table v9 con paginación de servidor y enlace directo a cada ficha.
  - `/usuarios/[id]` (`src/app/(protected)/usuarios/[id]/page.tsx` + `src/components/users/user-detail-manager.tsx`): encabezado con baneo/reactivación global, tarjetas por membresía para cambiar estado y plan con vencimiento opcional (mostrando equivalencias `basic_2usd` / `pro_3usd` en Karrito), asignación de estado o plan en aplicaciones sin membresía previa, últimos 15 registros de actividad y resumen de dispositivos sin tokens crudos.
  - **Reglas de seguridad y confirmación en UI:** botones de baneo y suspensión deshabilitados sobre la cuenta propia del superadministrador en sesión; diálogos de confirmación destructiva nombrando la acción y al usuario (`Banear cuenta` / `Cancelar`, `Suspender acceso` / `Cancelar`), incluyendo aviso explícito sobre `taxiya.profiles` al suspender en `taxiya_pasajeros` o `taxiya_conductores`.

## Hoja de ruta por fases
- Fase 0 (completada el 2026-12-05): base del proyecto, skills, documentación en `.agents`, autenticación de superadmin y layout protegido.
- Fase 1 (completada el 2026-12-05): métricas globales, selector dinámico de aplicaciones, gestión de aplicaciones, localidades y visor de `sync_errors`.
- Fase 2 (completada el 2026-12-05): listado global de usuarios, ficha de detalle, suspensiones/baneos y administración de suscripciones con protección anti-autobloqueo.
- Fase 3: publicidad multi-aplicación, compresión WebP menor a 80 KB y reportes para WhatsApp.
- Fase 4: módulos específicos de TaxiYa, Karrito y notificaciones push FCM.
- Fase 5: 14 días de operación en paralelo y baja de los paneles individuales anteriores.
