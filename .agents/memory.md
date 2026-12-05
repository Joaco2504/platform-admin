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
  - `is_superadmin`, `record_activity`, `get_active_banner`, `track_ad_event`, `get_dashboard_metrics`, `get_activity_series`, `get_app_breakdown`, `get_ads_report`, `admin_set_user_status`, `admin_set_subscription`, `admin_update_profile_name`.
- Columnas confirmadas en tablas de usuarios de `core`:
  - `core.profiles`: `id`, `email`, `phone`, `full_name`, `avatar_url`, `default_locality_id`, `is_superadmin`, `global_status` (`active` | `banned`), `created_at`, `updated_at`.
  - `core.app_memberships`: `id`, `user_id`, `app_id`, `role` (`user` | `admin` | `driver` | `passenger`), `status` (`active` | `suspended` | `pending_verification`), `subscription_tier` (`free` | `no_ads` | `premium`), `subscription_expires_at`, `last_seen_at`, `last_app_version`, `created_at`, `updated_at`.
  - `core.user_activity_daily`: `user_id`, `app_id`, `activity_date`, `locality_id`, `app_version`, `sessions_count`, `first_seen_at`, `last_seen_at`.
  - `core.device_tokens`: `id`, `user_id`, `app_id`, `fcm_token` (nunca expuesto en cliente), `platform`, `updated_at`.
- Columnas confirmadas en tablas de publicidad de `core`:
  - `core.ad_packages`: `id`, `name`, `description`, `max_apps`, `suggested_price_usd`, `priority_weight`, `is_active`, `created_at` (paquetes iniciales: `una_app`, `red_multiapp`, `red_destacada`).
  - `core.advertisers`: `id`, `business_name`, `contact_name`, `whatsapp`, `locality_id`, `billing_status` (`active` | `pending` | `paused`), `notes`, `created_at`.
  - `core.ad_campaigns`: `id`, `advertiser_id`, `package_id`, `title`, `image_url`, `action_type` (`whatsapp` | `url` | `deep_link` | `none`), `action_value`, `placement` (`home_banner` | `interstitial`), `is_house_ad`, `priority_weight`, `agreed_price`, `currency`, `starts_at`, `expires_at`, `is_active`, `created_at`, `legacy_ref`.
  - `core.ad_campaign_targets`: `id`, `campaign_id`, `app_id`, `locality_id` (`null` = todas las localidades).
  - `core.ad_metrics_daily`: `campaign_id`, `app_id`, `metric_date`, `impressions`, `clicks`.
- Formas confirmadas de los RPC de Fase 1, Fase 2 y Fase 3:
  - `get_dashboard_metrics(p_app_id)`: objeto JSON `{ date_ar, app_filter, active_last_1h, dau, wau, mau, stickiness_pct, retention_7d_pct, cross_app_users, ads_30d: { impressions, clicks, ctr_pct, active_revenue_usd, expiring_in_5_days } }`.
  - `get_activity_series(p_days, p_app_id)`: arreglo de `{ activity_date, active_users, total_sessions }`.
  - `get_app_breakdown(p_days, p_app_id)`: `{ by_version: [{ app_version, users }], by_locality: [{ locality_id, users }], by_tier: [{ subscription_tier, users }] }`.
  - `get_ads_report(p_days, p_app_id)`: arreglo de filas de rendimiento publicitario por campaña en el rango y aplicación seleccionados.
  - `admin_set_user_status(p_user_id, p_status, p_app_id)`: aplica estado global (`active` | `banned` con `p_app_id = null`) o por aplicación (`active` | `suspended` | `pending_verification` con `p_app_id`).
  - `admin_set_subscription(p_user_id, p_app_id, p_tier, p_expires_at)`: asigna plan (`free` | `no_ads` | `premium`) y vencimiento opcional (`null` para `free`).
  - `admin_update_profile_name(p_user_id, p_full_name)`: actualiza el nombre completo del perfil en `core.profiles`.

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
- UI (`shadcn/ui`, estilo `base-nova`): `alert`, `alert-dialog`, `badge`, `button`, `card`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `select`, `separator`, `sheet`, `switch`, `table`, `textarea`.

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

### Fase 3 (completada el 2026-12-05)
- **Capa de datos y compresión WebP (`src/modules/core/ads-*.ts`):**
  - `ads-types.ts`, `ads-constants.ts` (incluyendo `buildCampaignWhatsAppReport` y `buildWhatsAppUrl`), `ads-schemas.ts` (Zod para paquetes, anunciantes y campañas), `ads-queries.ts` (`getAdsPageData` combinando `core.get_ads_report(p_days, p_app_id)` con `ad_campaigns`, `ad_campaign_targets`, `advertisers`, `ad_packages`, `apps` y `localities`).
  - `ads-image-compress.ts`: compresión en navegador con `browser-image-compression` a `image/webp` menor a 80 KB (objetivo inicial `0.078` MB, máximo `1200` px para `home_banner` y `1440` px para `interstitial`, hasta 3 pasadas descendentes en calidad/dimensión antes de informar que conviene simplificar el diseño).
  - `ads-storage.ts`: validación de firma binaria RIFF/WEBP, límite de respaldo en servidor de 100 KB y limpieza best-effort de archivos únicamente cuando pertenecen al bucket `core_public` de este proyecto (sin tocar `taxiya_public`, `karrito` ni URLs externas).
- **Endpoint de subida (`src/app/api/ads/upload/route.ts`):** `POST /api/ads/upload` protegido con `requireSuperadminOrThrow()`, valida `image/webp`, magic bytes y `<= 100 KB`, sube a `core_public` bajo `campaigns/<uuid>.webp` con `cacheControl: "31536000"`. `src/proxy.ts` excluye `/api/` del redirect HTML a `/login` para devolver JSON `401/403` ante sesión vencida.
- **Server Actions (`src/modules/core/actions/ads.ts`):** protegidas con `requireSuperadminOrThrow()` y cliente admin, revalidando `/publicidad` y `/`:
  - Campañas: `createCampaignAction`, `updateCampaignAction` (reemplazo limpio y deduplicado de `ad_campaign_targets` sin violar `idx_ad_targets_unique` + limpieza de imagen anterior en `core_public`), `toggleCampaignActiveAction`, `deleteCampaignAction`.
  - Anunciantes: `createAdvertiserAction`, `updateAdvertiserAction`, `changeAdvertiserBillingStatusAction`.
  - Paquetes: `createAdPackageAction`, `updateAdPackageAction`, `toggleAdPackageActiveAction` (solo baja lógica, sin borrado físico).
- **Vistas y componentes (`/publicidad`):**
  - `src/app/(protected)/publicidad/page.tsx` con pestañas sincronizadas por `?tab=campanas|anunciantes|paquetes`, filtro global `?app=`, rango `?days=7|14|30`, 4 tarjetas de resumen y alerta con filtro rápido `?expiring=1` cuando hay campañas activas con `days_left <= 5`.
  - `src/components/ads/{ads-tabs-nav,campaigns-tab,campaign-form-dialog,advertisers-tab,advertiser-form-dialog,packages-tab,package-form-dialog}.tsx`: tablas TanStack Table v9, subida con compresión WebP y comparativa original vs. comprimido, botón `Copiar reporte` para WhatsApp, enlaces `wa.me` y confirmaciones destructivas.
  - `next.config.ts`: `images: { unoptimized: true }` para renderizar creativos WebP sin consumir cuota de Vercel Image Optimization.

### Fase 3.5 (completada el 2026-12-05)
- **Evaluación con `find-skills`:** se consultó `npx skills find recharts` una vez; las opciones halladas eran guías internas para contribuidores del repo `recharts/recharts` o snippets genéricos de terceros que se solapan con `impeccable` y `vercel-react-best-practices`, por lo que no se instaló ninguna skill adicional para mantener limpio el contexto.
- **Gráficos estadísticos mejorados (`/` y `/publicidad`):**
  - `src/components/dashboard/activity-chart.tsx`: área con degradado sutil, grilla horizontal tenue sin líneas verticales, fechas cortas en español rioplatense (`04 dic` mediante `formatDayMonthShortAR`), tooltip personalizado con `tabular-nums`, línea de referencia del promedio diario y control segmentado (`Comparativa` | `Usuarios activos` | `Sesiones`).
  - `src/components/dashboard/breakdown-card.tsx` y `src/components/dashboard/plans-donut-card.tsx`: barras horizontales proporcionales ordenadas para `Versiones activas` y `Localidades`, y gráfico de dona compacto con leyenda en `tabular-nums` para `Distribución de planes`; eliminación de tarjetas anidadas en el bloque de publicidad de `/`.
  - `src/components/ads/ads-performance-chart.tsx` + `core.ad_metrics_daily` en `src/modules/core/ads-queries.ts` (filtrado por `?app=` y `?days=`): evolución diaria de impresiones, clics y CTR diario en `/publicidad?tab=campanas` con estado vacío concreto.
- **Búsqueda en tiempo real y edición rápida en `/usuarios`:**
  - `src/components/users/{users-workspace,users-filters-bar}.tsx`: búsqueda en tiempo real con debounce de 300 ms, `router.replace(..., { scroll: false })`, reinicio de `?page=1`, guarda contra disparos duplicados, indicador de carga en el input (`useTransition`) y botón interno para limpiar el texto sin perder otros filtros.
  - `updateUserProfileNameAction` en `src/modules/core/actions/users.ts`: protegida con `requireSuperadminOrThrow()`, validada con Zod (1 a 60 caracteres sin espacios vacíos), invoca `core.admin_update_profile_name(p_user_id, p_full_name)` y revalida `/usuarios`, `/usuarios/[id]` y `/`.
  - `src/components/users/{users-table,inline-name-editor,membership-quick-popover}.tsx`: rediseño a 4 columnas limpias con avatar de iniciales, edición inline de nombre (`Enter`/`Escape`), popovers interactivos por membresía para cambiar plan/vencimiento/estado (con equivalencias `basic_2usd` / `pro_3usd` en Karrito), botón `+` para asignar una aplicación nueva y confirmación destructiva con aviso de `taxiya.profiles` al suspender en TaxiYa (bloqueada sobre la cuenta propia del superadmin).

## Hoja de ruta por fases
- Fase 0 (completada el 2026-12-05): base del proyecto, skills, documentación en `.agents`, autenticación de superadmin y layout protegido.
- Fase 1 (completada el 2026-12-05): métricas globales, selector dinámico de aplicaciones, gestión de aplicaciones, localidades y visor de `sync_errors`.
- Fase 2 (completada el 2026-12-05): listado global de usuarios, ficha de detalle, suspensiones/baneos y administración de suscripciones con protección anti-autobloqueo.
- Fase 3 (completada el 2026-12-05): publicidad multi-aplicación, paquetes, anunciantes, campañas con compresión WebP menor a 80 KB en `core_public` y reportes para WhatsApp.
- Fase 3.5 (completada el 2026-12-05): refinamiento visual con `impeccable`, rediseño de gráficos en `/` y `/publicidad`, búsqueda en tiempo real y edición rápida en línea de nombres y membresías en `/usuarios`.
- Fase 4: módulos específicos de TaxiYa, Karrito y notificaciones push FCM.
- Fase 5: 14 días de operación en paralelo y baja de los paneles individuales anteriores.
