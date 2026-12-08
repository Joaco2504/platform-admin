# Memory — Estado vivo de `platform-admin`

Última actualización: 2026-12-06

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
- **Regla permanente de jerarquía en módulos operativos por aplicación (`/taxiya`, `/karrito` y futuros módulos):** el orden obligatorio de bloques es siempre **Encabezado -> Tarjetas de indicadores superiores -> Pestañas y tablas/listados operativos -> Gráficos estadísticos al final** (las tablas operativas van siempre arriba de los gráficos).

## Sistema de diseño Aurora Analytics
- **Paleta en modo claro (`:root`):**
  - Fondo general: `#F5F4FF`
  - Superficie principal: `#FFFFFF`
  - Superficie secundaria: `#F0EFFB`
  - Texto principal: `#18213B`
  - Texto secundario: `#64718B`
  - Bordes: `#E3E3F2`
  - Color primario: `#6657F5` (foreground `#FFFFFF`)
  - Primario secundario: `#A99BFF`
  - Turquesa: `#20C9A7`
  - Ámbar: `#FF9F43`
  - Azul informativo: `#2797E8`
  - Éxito: `#20B987`
  - Advertencia: `#F4A340`
  - Error / destructivo: `#E65C70`
- **Paleta en modo oscuro (`.dark`):**
  - Fondo general: `#0B1020`
  - Superficie principal: `#151D31`
  - Superficie secundaria: `#1B2740`
  - Texto principal: `#F4F7FF`
  - Texto secundario: `#9AAAC5`
  - Bordes: `#293650`
  - Color primario: `#8B7CFF` (foreground `#0B1020`)
  - Primario secundario: `#6657F5`
  - Turquesa: `#20D9C2`
  - Ámbar: `#FFB454`
  - Azul informativo: `#38A9F5`
  - Éxito: `#32D6A2`
  - Advertencia: `#FFC06B`
  - Error / destructivo: `#FF7185`
- **Tokens globales (`src/app/globals.css`):** variables mapeadas a `shadcn/ui` y tokens semánticos propios (`--aurora-*`, radios `--radius-*`, sombras diferenciadas por tema `--aurora-shadow-xs..lg`, duraciones `--duration-fast|normal|slow`, curva `--ease-aurora` y regla global `@media (prefers-reduced-motion: reduce)`).
- **Tipografías autoalojadas (Fontsource Variable, sin dependencia de Google Fonts en build):**
  - `--font-display`: `@fontsource-variable/manrope` (`Manrope Variable`, pesos `200–800`; títulos principales ExtraBold, encabezados y métricas Bold, indicadores Semibold).
  - `--font-sans`: `@fontsource-variable/inter` (`Inter Variable`, pesos `100–900`; navegación Medium, textos descriptivos Regular, etiquetas y botones Semibold).
  - `--font-mono`: `@fontsource-variable/jetbrains-mono` (`JetBrains Mono Variable`, pesos `100–800`; identificadores técnicos, versiones, fechas y cifras alineadas con `tabular-nums`).
- **Iconografía Flaticon (`@flaticon/flaticon-uicons`):**
  - Se importa únicamente la familia `regular-rounded` (`@flaticon/flaticon-uicons/css/regular/rounded.css`) en `src/app/layout.tsx`, sin mezclar estilos outline, solid ni 3D.
  - Registro tipado de 91 claves semánticas verificadas en `src/lib/design/icons.ts` y componente accesible `<AppIcon />` en `src/components/aurora/app-icon.tsx`.
  - **Atribución legal de licencia gratuita:** implementada de forma discreta en el pie de `src/components/layout/admin-drawer.tsx` (`Íconos por Flaticon` hacia `https://www.flaticon.com/uicons` con `target="_blank" rel="noopener noreferrer"`).
- **Primitivas animadas livianas (referencia React Bits):**
  - Se ejecutó `npx skills find "react bits"` una sola vez: el repositorio oficial `DavidHDev/react-bits` solo publica guías generales de revisión de animaciones (`improve-animations`, `review-animations`, `find-animation-opportunities`, `apple-design`) que se solapan con `impeccable`, y el resto son skills de terceros; no se instaló ninguna skill extra y se usan directamente `https://reactbits.dev/` y `https://github.com/DavidHDev/react-bits` como referencia.
  - Primitivas livianas React 19 + Tailwind v4 en `src/components/aurora/motion/` (sin WebGL/`three`/`ogl`/`pixi.js`), todas respetando `prefers-reduced-motion` vía `usePrefersReducedMotion`: `CountUp`, `AnimatedContent`, `FadeContent` y `SpotlightSurface`.
- **Motor de gráficos Apache ECharts (`echarts@6.1.0`):**
  - Configuración modular en `src/lib/charts/echarts-setup.ts` (`echarts/core` + `LineChart`, `BarChart`, `PieChart`, `ScatterChart`, `HeatmapChart`, `GridComponent`, `TooltipComponent`, `LegendComponent`, `MarkLineComponent`, `TitleComponent`, `DatasetComponent`, `VisualMapComponent`, `CanvasRenderer`).
  - Temas `auroraLight` y `auroraDark` registrados en `src/lib/charts/aurora-themes.ts` con paleta exacta Aurora Analytics, tipografías `Manrope`/`Inter`/`JetBrains Mono`, ejes discretos, grilla horizontal tenue y tooltips con contraste verificado.
  - Componente reutilizable `src/components/aurora/echart.tsx` sincronizado con `next-themes`, `ResizeObserver`, `prefers-reduced-motion`, estados `loading`/`empty` y limpieza de instancia (`.dispose()`) al desmontar.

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
- Runtime: `next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1`, `@supabase/supabase-js`, `@supabase/ssr`, `echarts@6.1.0` (único motor de gráficos tras desinstalar `recharts`), `@tanstack/react-table` (v9 `useTable` + `tableFeatures`), `zod`, `react-hook-form`, `@hookform/resolvers`, `sonner@2.0.8`, `@flaticon/flaticon-uicons@3.3.1`, `lucide-react` (restringido exclusivamente a 5 primitivos base generados por shadcn en `src/components/ui/{checkbox,dialog,dropdown-menu,select,sheet}.tsx`; 0 imports en páginas ni componentes propios), `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`, `browser-image-compression`, `next-themes`, `server-only`, `@base-ui/react`, `class-variance-authority`, `cn`.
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

### Fase R0 (completada el 2026-12-05)
- **Tokens Aurora Analytics y tipografías locales:** reemplazo completo de la paleta ámbar/celeste anterior en `src/app/globals.css` por los tokens claro/oscuro de Aurora Analytics, radios, sombras, transiciones y `@media (prefers-reduced-motion: reduce)`; carga local de `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` y `@flaticon/flaticon-uicons/css/regular/rounded.css` en `src/app/layout.tsx` (eliminando `geist`).
- **Iconografía Flaticon:** registro tipado `src/lib/design/icons.ts` con 52 claves semánticas verificadas en `rounded.css` y componente `<AppIcon />` en `src/components/aurora/app-icon.tsx`. Atribución obligatoria a Flaticon pendiente de ubicar en el pie del Drawer en Fase R1.
- **Primitivas animadas livianas (React Bits):** `use-reduced-motion.ts`, `count-up.tsx` (`CountUp`), `animated-content.tsx` (`AnimatedContent` y `FadeContent`) y `spotlight-surface.tsx` (`SpotlightSurface`) en `src/components/aurora/motion/`.
- **Motor Apache ECharts:** `src/lib/charts/echarts-setup.ts`, `src/lib/charts/aurora-themes.ts` (`auroraLight` y `auroraDark`) y `src/components/aurora/echart.tsx` (`<EChart />`). Se mantiene `recharts` instalado hasta Fase R5 para no romper `/` ni `/publicidad`.

### Fase R1 (completada el 2026-12-05)
- **Notificaciones Toast (`sonner@2.0.8`):** `<AuroraToaster />` y `<AuroraTooltipProvider>` montados globalmente en `src/app/layout.tsx`, sincronizados con `next-themes`, tokens Aurora Analytics e íconos Flaticon; wrapper tipado `src/components/aurora/toast-notification.tsx` (`notifySuccess`, `notifyError`, `notifyWarning`, `notifyInfo`, `dismissNotification`).
- **Eliminación de barra lateral fija y navegación con Drawer:**
  - `src/components/aurora/drawer.tsx`: primitiva reutilizable con backdrop translúcido, cierre con clic fuera / tecla `Escape` / botón de cierre, bloqueo de scroll en `body`, ARIA (`role="dialog"`, `aria-modal="true"`) y trampa/retorno de foco.
  - `src/components/layout/admin-drawer.tsx`: navegación única para escritorio, tablet y móvil con `<AppIcon />`, resaltado violeta en sección activa, preservación de `?app=`, indicador real de estado del sistema en el pie (aplicaciones activas + conteo `head: true` de `core.sync_errors` en las últimas 24 h vía `getShellLayoutData` en `src/modules/core/queries.ts`) y atribución obligatoria a Flaticon (`Íconos por Flaticon`).
- **Barra superior y `/login` Aurora Analytics:**
  - `src/components/layout/admin-shell.tsx`: sin sidebar fija en ningún breakpoint; cabecera con botón hamburger (`IconButton` con tooltip `Abrir menú`), marca compacta `Platform Admin`, `AppScopeSelector` rediseñado diferenciando `Todas las aplicaciones` (`layers`) de una aplicación puntual (`app` + indicador de estado), identificación de cuenta (`fullName` cargado sin consulta extra desde `requireSuperadmin` + iniciales + rol `Superadmin`), `ThemeToggle` con `<AppIcon />` y botón visible de cierre de sesión conectado a `signOutAction`.
  - `src/app/login/page.tsx` y `src/components/auth/login-form.tsx`: estética Aurora Analytics (fondo con gradiente radial sutil, tarjeta con sombra moderada, `Manrope` + `Inter`, Flaticon `<AppIcon />`, botón primario violeta con estado `loading`) manteniendo intacta `signInAction`.
- **Inventario de biblioteca reutilizable en `src/components/aurora/` (barril `src/components/aurora/index.ts`):**
  - Fundación y visualización: `AppIcon`, `EChart`, `CountUp`, `AnimatedContent`, `FadeContent`, `SpotlightSurface`, `usePrefersReducedMotion`.
  - Acciones y overlays: `AuroraButton` (4 variantes + 7 estados), `IconButton`, `Drawer`, `AuroraTooltip`, `AuroraTooltipProvider`, `AuroraDropdownMenu` (+ subcomponentes), `Modal`, `ConfirmationDialog`, `AuroraToaster` (+ `notify*`).
  - Datos, filtros y estados: `MetricCard`, `ChartCard`, `DataTable` (`TanStack Table v9` con ordenamiento vía `auroraTableFeatures` y `createAuroraColumnHelper`), `SearchInput`, `FilterSelect`, `DateRangeSelector`, `Pagination`, `StatusBadge`, `PlanBadge`, `ApplicationBadge`, `EmptyState`, `LoadingState`, `ErrorState`.

### Fase R2 (completada el 2026-12-05)
- **Rediseño completo de Resumen (`/`):** eliminado todo uso de `recharts` y `lucide-react` en `src/app/(protected)/page.tsx`, `src/components/dashboard/*` y `src/components/core/refresh-button.tsx` (`recharts` permanece en `package.json` hasta Fase R5 por `/publicidad`).
- **Encabezado analítico y utilitarios:** `Resumen` en `Manrope ExtraBold` con alcance activo y fecha operativa de Argentina (`formatDayMonthYearShortAR` en `src/modules/core/formatters.ts`), `DaysRangeSelector` sobre `DateRangeSelector`, `RefreshButton` sobre `AuroraButton` con estado `loading`, fallback de `<Suspense>` con `LoadingState` y fallo de servidor con `ErrorState`. `getDashboardBundle` garantiza `p_days >= 7` y orden cronológico ascendente en `series`.
- **Siete métricas superiores (`summary-metrics-grid.tsx` + `dau-sparkline.tsx`):** grilla equilibrada 4 + 3 con `MetricCard`, `<AppIcon />`, `CountUp` y `AnimatedContent`; tarjeta `Activos hoy (DAU)` con variación porcentual real hoy vs. ayer (omitida si el día anterior es `0`, sin datos ficticios) y sparkline compacto en Apache ECharts de los últimos 7 días.
- **Publicidad 30 días (`ads-summary-section.tsx`):** bloque destacado con acceso directo a `/publicidad` (preservando `?app=`), 4 indicadores con `CountUp` (`Impresiones`, `Clics`, `CTR` a 2 decimales, `Ingresos activos` en USD) y franja de vencimientos próximos (`Ver vencimientos` hacia `/publicidad?tab=campanas&expiring=1` o estado saludable sin vencimientos).
- **Gráficos en Apache ECharts y desgloses:**
  - `activity-chart.tsx`: migrado a `ChartCard` + `<EChart />` con selector `Comparativa | Usuarios activos | Sesiones`, áreas degradadas violeta/turquesa, leyenda interactiva, `markLine` del promedio diario real, tooltip rioplatense (`04 dic 2026`) en `JetBrains Mono` y estado vacío cuando no hay actividad.
  - `breakdown-card.tsx`: barras horizontales proporcionales redondeadas dentro de `ChartCard` para `Versiones activas` (`version`, códigos en `JetBrains Mono` y `Sin versión`) y `Localidades` (`mapPin`, nombres legibles desde `core.localities` y `Sin localidad`).
  - `plans-donut-card.tsx`: migrado a dona Apache ECharts (`radius: ["62%", "82%"]`, `padAngle: 3`, `borderRadius: 6`) dentro de `ChartCard` (`crown`) con total centrado en `Manrope Bold`, colores semánticos por tema, tooltip personalizado, leyenda con conteo y porcentaje, y `EmptyState` cuando el total es `0`.

### Fase R3 (completada el 2026-12-05)
- **Rediseño completo de Usuarios (`/usuarios` y `/usuarios/[id]`):** eliminados todos los imports de `lucide-react` en `src/app/(protected)/usuarios/**` y `src/components/users/*`, conservando intactas todas las Server Actions (`setUserStatusAction`, `setUserSubscriptionAction`, `updateUserProfileNameAction`), validaciones Zod, protecciones anti-autobloqueo y consultas reales.
- **Encabezado e indicadores (`/usuarios`):** `src/app/(protected)/usuarios/page.tsx` y `src/components/users/users-metrics-strip.tsx` con `Manrope ExtraBold`, alcance activo (`?app=`), `RefreshButton`, 3 `MetricCard` (`Perfiles encontrados`, `Cuentas con baneo global`, `Usuarios en más de una aplicación`) con `CountUp` y `AnimatedContent`, fallback `<Suspense>` con `LoadingState` y manejo de errores con `ErrorState`.
- **Bloque independiente de buscador y filtros (`users-filters-bar.tsx`):** tarjeta Aurora con `SearchInput` (debounce de 300 ms, `router.replace(..., { scroll: false })`, reinicio de `?page=1`, indicador `useTransition` y botón interno de limpieza), 3 `FilterSelect` (`Estado global`, `Estado de membresía`, `Plan`), interruptor `Solo usuarios en 2 o más aplicaciones` (`?cross=1`) y botón `Limpiar filtros` (`AuroraButton` `tertiary`).
- **Tabla de usuarios en 5 columnas (`users-table.tsx`, `inline-name-editor.tsx`, `membership-quick-popover.tsx`):** sobre `DataTable` y `Pagination` (con tarjetas móviles `renderMobileCard` sin desbordamiento horizontal):
  1. `Usuario`: avatar circular Aurora, `InlineNameEditor` (`Enter`/`Escape` conectado a `updateUserProfileNameAction` + `notifySuccess`/`notifyError`), etiqueta `Superadmin`, correo y teléfono en `JetBrains Mono`.
  2. `Membresías`: etiquetas interactivas combinando `ApplicationBadge` y `PlanBadge` + indicador de suspensión/pendiente, popover de edición de plan/vencimiento (con equivalencia `basic_2usd`/`pro_3usd` en Karrito) y estado, botón `+` (`IconButton`) abriendo `AssignMembershipModal`, y `ConfirmationDialog` al suspender (con aviso sobre `taxiya.profiles` en TaxiYa y bloqueo sobre la cuenta propia).
  3. `Localidad y actividad`: localidad legible y última actividad AR en `JetBrains Mono`.
  4. `Estado`: `StatusBadge` diferenciando `Baneado`, `Inactivo` (sin actividad > 30 días respecto a `session.verifiedAt` o todas las membresías suspendidas, con tooltip del motivo real) y `Activo`.
  5. `Acciones`: enlace `Ver ficha`, botón rápido `Editar` para activar la edición en línea del nombre y `AuroraDropdownMenu` (`Ver ficha completa`, `Agregar membresía`, `Banear cuenta` / `Reactivar cuenta` con `ConfirmationDialog`).
- **Ficha individual (`/usuarios/[id]` y `user-detail-manager.tsx`):** botón volver (`AuroraButton` `tertiary` + `chevronLeft`), tarjeta de perfil con edición en línea / `Editar nombre`, estado global y baneo/reactivación protegidos, tarjetas por membresía con `ApplicationBadge`/`PlanBadge`/`StatusBadge`, bloque para asignar nueva app, y sección inferior en 2 bloques responsive con los últimos 15 registros de `core.user_activity_daily` y resumen de `core.device_tokens` sin tokens crudos. Todas las acciones notifican con `notifySuccess`/`notifyError`.

### Fase R4 (completada el 2026-12-05)
- **Enriquecimiento de consultas de aplicaciones (`src/modules/core/{types,queries}.ts` y `actions/apps.ts`):**
  - `getCoreAppsWithStats(session)`: enriquece cada registro de `core.apps` con métricas reales desde `core.app_memberships` (total de usuarios registrados y desglose por plan `free`/`no_ads`/`premium` y estado `active`/`suspended`/`pending_verification`) y `core.user_activity_daily` (`COUNT(DISTINCT user_id)` de los últimos 30 días).
  - `getCoreAppDetail(session, appId)`: consulta la aplicación puntual, `core.get_dashboard_metrics(appId)`, `core.get_activity_series(30, appId)` y el desglose de membresías; devuelve `null` si el `id` no existe para responder con `notFound()`.
  - `updateAppAction` y `changeAppStatusAction` ahora revalidan también `/aplicaciones/[id]`.
- **Rediseño de Aplicaciones (`/aplicaciones` y `/aplicaciones/[id]`):**
  - `src/app/(protected)/aplicaciones/page.tsx` y `src/components/apps/{apps-manager,app-form-dialog}.tsx`: encabezado en `Manrope ExtraBold`, 4 `MetricCard` con `CountUp` y `AnimatedContent`, barra de búsqueda/filtro de estado/ordenamiento y selector de vista `Tarjetas` (`SpotlightSurface`) / `Tabla` (`DataTable` + `Pagination`), acciones en `AuroraDropdownMenu`, `ConfirmationDialog` obligatorio al pasar a `maintenance` o `disabled`, y modal `app-form-dialog.tsx` en Aurora `Modal` + `notifySuccess`/`notifyError` manteniendo `id` solo lectura al editar, validación semver y JSON.
  - `src/app/(protected)/aplicaciones/[id]/page.tsx` y `src/components/apps/app-detail-view.tsx`: nueva ruta protegida con enlace volver, encabezado con accesos directos filtrados (`/?app=`, `/usuarios?app=`, `/publicidad?app=`), 5 indicadores reales (activos última hora, DAU, WAU, MAU y usuarios registrados), gráfico de actividad de 30 días en Apache ECharts (`ActivityChart`), desglose de membresías por plan y estado, visor de `config` JSON en `JetBrains Mono` con botón para copiar y bloque de `maintenance_message`.
- **Rediseño integral de Publicidad (`/publicidad`):**
  - `src/app/(protected)/publicidad/page.tsx` y `src/components/ads/{ads-workspace,ads-tabs-nav}.tsx`: encabezado en `Manrope ExtraBold` con alcance activo, `DateRangeSelector` (`7`/`14`/`30` días), `RefreshButton` y botón primario contextual (`Nueva campaña`, `Nuevo anunciante` o `Nuevo paquete`); 2 bloques de KPIs con `MetricCard` y `CountUp` (estado real de campañas `Activas`, `Pendientes` programadas/pausadas, `Finalizadas` con `expires_at <= now()`, y `Próximos vencimientos` con toggle rápido `?expiring=1`; más rendimiento `Impresiones`, `Clics`, `CTR` e `Ingresos activos`); pestañas Aurora con conteo en `JetBrains Mono`.
  - `src/components/ads/ads-performance-chart.tsx`: migrado de Recharts a Apache ECharts (`ChartCard` + `<EChart />`) usando `core.ad_metrics_daily`, con control segmentado `Comparativa` (doble eje Y: barras violetas de `Impresiones` + curva suavizada turquesa de `Clics`), `Impresiones` y `Clics`, `markLine` de promedio diario, tooltip rioplatense con CTR diario en `JetBrains Mono` y estado vacío claro.
  - `finishCampaignAction` en `src/modules/core/actions/ads.ts` (validada con `finishCampaignSchema` y `requireSuperadminOrThrow()`, establece `is_active = false` y `expires_at = now()`, revalida `/publicidad` y `/`) junto con ajuste en `computeCampaignStatus` (`ads-queries.ts`) para clasificar siempre `expires_at <= now()` como `expired` (`Finalizada`).
  - `src/components/ads/{campaigns-tab,campaign-form-dialog,advertisers-tab,advertiser-form-dialog,packages-tab,package-form-dialog}.tsx`: migrados a `DataTable`, `SearchInput`, `FilterSelect`, `Pagination`, vistas móviles `renderMobileCard`, `Modal`, `StatusBadge`, `ApplicationBadge`, `ConfirmationDialog` y `sonner` (`notifySuccess`/`notifyError`); vista previa ampliable de creativos, compresión WebP cliente `< 80 KB`, subida a `/api/ads/upload`, segmentación deduplicada en `core.ad_campaign_targets`, enlaces `wa.me` y baja lógica de paquetes preservados al 100%.
- **Limpieza de imports en R4:** 0 imports de `lucide-react` y 0 imports de `recharts` en `/aplicaciones/**`, `/publicidad/**`, `src/components/apps/*` y `src/components/ads/*` (`recharts` permanece en `package.json` hasta la limpieza final de Fase R5).
- **Íconos agregados a `src/lib/design/icons.ts` (total 72 verificados en `rounded.css`):** `grid`, `list`, `play`, `pause`, `stop` (`fi-rr-stop-circle`), `power`, `flag`.

### Fase R5 (completada el 2026-12-05 — cierre del rediseño Aurora Analytics)
- **Rediseño analítico de Localidades (`/localidades`):**
  - `getLocalitiesAnalytics(session, appId)` en `src/modules/core/queries.ts`: cruza `core.localities`, `core.profiles` (filtrado por `?app=` vía `core.app_memberships` cuando está activo) y `core.user_activity_daily` (últimos 30 días) para calcular totales, usuarios registrados y porcentaje por localidad, activos 30d, localidad líder y perfiles sin identificar (`default_locality_id IS NULL`).
  - `src/app/(protected)/localidades/page.tsx`, `src/components/localities/{localities-manager,localities-ranking-chart,locality-form-dialog}.tsx`: encabezado en `Manrope ExtraBold` con alcance activo, `RefreshButton` y `Nueva localidad`; 4 `MetricCard` con `CountUp` (`Total de localidades`, `Usuarios con localidad`, `Localidad líder`, `Sin identificar`); ranking territorial horizontal en Apache ECharts (`ChartCard` + `<EChart />` con barras redondeadas `[0, 8, 8, 0]`, etiquetas `JetBrains Mono` y tooltip claro/oscuro); buscador/filtros/ordenamiento; tabla en `DataTable` + `Pagination` + `renderMobileCard` con barra proporcional por localidad, `StatusBadge`, baja lógica con `ConfirmationDialog` y modal `LocalityFormDialog` sobre `Modal` + `sonner`.
- **Rediseño operativo de Errores de sincronización (`/errores-sincronizacion`):**
  - Columna `resolved_at timestamptz` verificada en vivo en `core.sync_errors`.
  - `getSyncErrorsBundle(session, { schemaFilter, stateFilter })` en `src/modules/core/queries.ts` y actualización de `getShellLayoutData` para que el badge e indicador de las últimas 24 h del `AdminDrawer` cuenten únicamente errores pendientes (`resolved_at IS NULL`).
  - Nuevas Server Actions en `src/modules/core/actions/sync-errors.ts` (protegidas con `requireSuperadminOrThrow()`, revalidando `/errores-sincronizacion` y `("/", "layout")`): `toggleSyncErrorResolvedAction` (`resolved_at = now()` o `null`) y `deleteResolvedSyncErrorsAction`, junto con `deleteSyncErrorAction` y `purgeOldSyncErrorsAction`.
  - `src/app/(protected)/errores-sincronizacion/page.tsx` y `src/components/sync-errors/sync-errors-manager.tsx`: encabezado con acciones masivas controladas (`Eliminar resueltos` y `Limpiar anteriores a 7 días` con `ConfirmationDialog`), 5 `MetricCard` (`Errores totales`, `Pendientes`, `Resueltos`, `Último registro`, `Orígenes afectados`), búsqueda + filtros sincronizados por URL (`?schema=` y `?state=`), `DataTable` con ordenamiento, `Pagination` (20 filas/página), vista móvil, `Modal` de detalle técnico (`error_message`, metadatos, `payload` JSON con scroll horizontal y botón `Copiar detalle` con `notifySuccess`) y estado vacío positivo cuando no hay fallos.
- **Limpieza técnica final y auditoría de las 6 secciones:**
  - Desinstalado `recharts` (`npm uninstall recharts`); 0 referencias en `src/` y `package.json`.
  - 0 imports de `lucide-react` en páginas (`src/app/`) y componentes propios; permanece instalado únicamente por los 5 primitivos base de `shadcn/ui` en `src/components/ui/{checkbox,dialog,dropdown-menu,select,sheet}.tsx`.
  - Eliminados archivos y constantes huérfanos heredados (`src/components/core/phase-placeholder.tsx`, `src/components/users/user-status-badges.tsx` y `SIDEBAR_NAV_ITEMS` en `src/modules/core/constants.ts`).
  - Verificadas las 72 clases `fi-rr-*` de `src/lib/design/icons.ts` contra `@flaticon/flaticon-uicons/css/regular/rounded.css` (`0` faltantes), agregada tarjeta móvil `renderMobileCard` a `apps-manager.tsx` (cobertura responsive 100% en todas las tablas) y auditada toda la redacción contra `.agents/guia-redaccion-interfaz-anti-ia.md`.
- **Rutas listas para producción (100% Aurora Analytics):** `/login`, `/`, `/aplicaciones`, `/aplicaciones/[id]`, `/usuarios`, `/usuarios/[id]`, `/publicidad`, `/notificaciones`, `/localidades`, `/errores-sincronizacion`, `/taxiya`, `/karrito`, `/api/ads/upload`, `/api/taxiya/driver-docs` y `/api/taxiya/upload-logo`.

### Fase 4A — Módulo operativo TaxiYa (`/taxiya`, completada el 2026-12-05)
- **Inspección en vivo del esquema `taxiya` y buckets:**
  - `taxiya.landmarks`: `landmarks_status_check` acepta `pending | approved | rejected`; `landmarks_category_check` acepta `health | education | commerce | transport | neighborhood | public_space | personal`. Coordenadas PostGIS `geography(Point,4326)` decodificadas en TypeScript puro desde EWKB hexadecimal (`decodeEwkbPoint`) para enlaces a Google Maps sin RPC adicional.
  - `taxiya.support_tickets`: `support_tickets_status_check` acepta `open | in_review | resolved`; `category` sin restricción `CHECK` (texto libre).
  - `taxiya.profiles`: `profiles_account_status_check` acepta `pending | active | suspended | revoked`; nunca se selecciona ni expone `fcm_token`.
  - `taxiya.trips`: `trips_status_check` acepta `searching | accepted | arriving | in_progress | completed | cancelled`.
  - Storage verificado: `taxiya_private` (`public: false`) almacena rutas relativas `<user_id>/{selfie,license_front,license_back,municipal_permit}.png`; `taxiya_public` (`public: true`) almacena URLs públicas de `cars/...` y los nuevos logotipos en `companies/<uuid>.webp`.
  - Localidades activas en `taxiya.localities`: Belén (empresas privadas + independientes) y Andalgalá (solo independientes).
- **Navegación y capa de datos (`src/components/layout/admin-drawer.tsx`, `src/modules/taxiya/`):**
  - Agregado grupo separado `Módulos` en `AdminDrawer` con acceso a `/taxiya` (`taxi`); `/taxiya` consulta siempre el esquema `taxiya` sin bloquearse ante `?app=` y filtra internamente por `?locality=all|<uuid>`, `?days=14|30` y `?tab=conductores|empresas|puntos|soporte`.
  - `src/modules/taxiya/{constants,types,schemas,storage,logo-compress,queries,actions}.ts`: reglas inamovibles preservadas (cero tarifas, cobros ni comisiones de viaje), normalización segura de rutas de storage, compresión cliente WebP `< 80 KB` para logos y Server Actions protegidas con `requireSuperadminOrThrow()`.
- **Endpoints protegidos:**
  - `POST /api/taxiya/driver-docs` (`src/app/api/taxiya/driver-docs/route.ts`): validado con `requireSuperadminOrThrow()`, genera URLs firmadas temporales de 60 segundos (`createSignedUrl(path, 60)`) sobre `taxiya_private` con `Cache-Control: no-store` y resuelve `car_photo_url` de `taxiya_public`.
  - `POST /api/taxiya/upload-logo` (`src/app/api/taxiya/upload-logo/route.ts`): validado con `requireSuperadminOrThrow()`, verifica `image/webp`, firma RIFF/WEBP y `<= 100 KB`, sube a `taxiya_public/companies/<uuid>.webp` y limpia el logotipo reemplazado en `updateTaxiCompanyAction`.
- **Interfaz Aurora Analytics (`/taxiya` y `src/components/taxiya/*`):**
  - Encabezado con selector de `taxiya.localities`, `RefreshButton`, botón contextual `Nueva empresa`, 5 `MetricCard` (`Conductores en línea`, `Legajos pendientes`, `Habilitaciones por vencer`, `Puntos por aprobar`, `Tickets abiertos` con alerta de emergencias), gráfico compacto Apache ECharts `TaxiyaTripsChart` (`14` / `30` días) y 4 pestañas en `DataTable` + `Pagination` + vistas móviles:
    - `Conductores`: filtros por estado, empresa/independiente y habilitación por vencer/vencida; `DriverReviewModal` con documentos privados firmados por 60 s + botón `Renovar vistas` + zoom ampliable, edición de empresa y vencimiento municipal, moderación vía `core.admin_set_user_status(..., 'taxiya_conductores')` (y soporte para `revoked` asegurando `suspended` en `core.app_memberships` y `revoked` en `taxiya.profiles`) con bloqueo anti-autobloqueo.
    - `Empresas`: gestión de `taxiya.taxi_companies` con logotipo WebP, color HEX, nota informativa no bloqueante en localidades de solo independientes (Andalgalá) y baja lógica con `ConfirmationDialog`.
    - `Puntos de referencia`: moderación (`Aprobar`/`Rechazar`), edición de nombre/categoría (`landmarks_category_check`), enlace a Google Maps por EWKB y eliminación con `ConfirmationDialog`.
    - `Soporte`: priorización obligatoria de emergencias abiertas arriba + franja de alerta roja, filtros por estado/emergencias/localidad y modal de detalle con enlace `wa.me`, viaje vinculado (sin tarifas) y cambio de estado (`open | in_review | resolved`).
- **Íconos agregados a `src/lib/design/icons.ts` (total 84 verificados en `rounded.css`):** `taxi`, `car`, `building`, `headset`, `idBadge`, `document`, `star`, `phone`, `siren`, `map`, `route`, `palette`.

### Fase 4B — Ajuste en `/taxiya` y módulo operativo Karrito (`/karrito`, completada el 2026-12-05)
- **Ajuste de orden en `/taxiya` (`src/components/taxiya/taxiya-workspace.tsx`):** reordenado para ubicar `TaxiyaTabsNav` y el listado operativo activo inmediatamente debajo de las `MetricCard`, moviendo `TaxiyaTripsChart` al final de la página. Regla fijada permanentemente para todos los módulos por aplicación.
- **Inspección en vivo del esquema `karrito`:**
  - `karrito.app_config` (9 claves reales: `{free,basic,pro}_{daily_ai_limit,max_ai_chars,max_lists}`): `key` PK `text`, `value` `text`, `description` `text`, `updated_at` `timestamptz`.
  - `karrito.users_profile` (52 perfiles; `display_name` y `email` pueden ser nulos en cuentas anónimas; `plan_tier` en `free | basic_2usd | pro_3usd`; `daily_ai_count`, `last_ai_date`, `is_banned`, `city`; nunca se selecciona `fcm_token`).
  - `karrito.shopping_lists` (50 listas), `karrito.list_items` (321 ítems con `store_category`, `aisle_name`, `is_checked`), `karrito.list_members` (0 filas), `karrito.learned_items` (520 filas con `preferred_store`, `use_count`), `karrito.admin_users` (1 fila).
- **Navegación (`src/components/layout/admin-drawer.tsx`):** agregado `Karrito` (`/karrito`, ícono `shoppingCart`) en el grupo `Módulos` debajo de `TaxiYa`; `/karrito` consulta siempre el esquema `karrito` sin depender del `?app=` global.
- **Capa de dominio y acciones (`src/modules/karrito/`):**
  - `constants.ts`, `types.ts`, `schemas.ts`, `queries.ts` (`getKarritoPageData` con fecha operativa de Argentina para `Consultas IA hoy`, fallback automático a `karrito.learned_items` si `list_items` no tuviera categorías, y sin exponer `fcm_token`) y `actions.ts` (`createKarritoConfigAction`, `updateKarritoConfigAction`, `deleteKarritoConfigAction` protegidas con `requireSuperadminOrThrow()` operando únicamente sobre `karrito.app_config`, sin escrituras sobre `karrito.users_profile` para evitar disparar `trg_karrito_profile_to_core`).
- **Interfaz Aurora Analytics (`/karrito` y `src/components/karrito/*`):**
  - Encabezado con enlace `Ver publicidad de Karrito` (`/publicidad?app=karrito`), `RefreshButton` y `Nueva clave` contextual; 4 `MetricCard` (`Consultas IA hoy`, `Listas de compras`, `Ítems cargados`, `Claves de configuración`).
  - Pestañas operativas (`?tab=configuracion|consumo-ia|listas`) arriba de los gráficos:
    - `Configuración`: `DataTable` + `SearchInput` + `Pagination` + vista móvil sobre `karrito.app_config`, `ConfigFormDialog` (`Modal` con `key` en solo lectura al editar), `ConfirmationDialog` advirtiendo impacto en la app móvil y nota sobre administración unificada de anuncios en `/publicidad?app=karrito`.
    - `Consumo de IA`: vista de solo lectura sobre `karrito.users_profile` con búsqueda, filtros por plan (`free`/`basic_2usd`/`pro_3usd`) y actividad IA (`Con uso hoy` / `Con historial de uso`), ordenamiento, `PlanBadge` + clave nativa y acceso `Gestionar usuario` hacia `/usuarios/[id]`.
    - `Listas`: `DataTable` sobre `karrito.shopping_lists` con propietario (`/usuarios/[id]`), visibilidad (`Compartida` + `share_code` / `Privada`), miembros, progreso de ítems marcados/totales y última actualización AR.
  - Bloque analítico al final (`karrito-analytics-section.tsx`) en Apache ECharts: barras horizontales redondeadas de categorías de comercio (`store_category`) y evolución diaria de listas creadas/actualizadas con `DateRangeSelector` (`14` / `30` días).
- **Íconos agregados a `src/lib/design/icons.ts` (total 91 verificados en `rounded.css`):** `shoppingCart`, `listCheck`, `sliders`, `brain`, `tag`, `share`, `key`.

### Fase 4C — Módulo de notificaciones push multi-proyecto FCM (`/notificaciones`, completada el 2026-12-05)
- **Inspección en vivo de `core` y `taxiya`:**
  - `core.apps.config`: verificado `{"firebase_key": "taxiya"}` en `taxiya_pasajeros` y `taxiya_conductores`, y `{"firebase_key": "karrito"}` en `karrito`.
  - `core.push_logs`: confirmadas columnas reales (`id`, `sent_by`, `app_id`, `locality_id`, `title`, `body`, `data`, `targeted_tokens`, `sent_count`, `failed_count`, `pruned_tokens`, `status`, `error_summary`, `created_at`) y restricción `push_logs_status_check` (`completed | partial | failed | dry_run`).
  - `core.device_tokens`: confirmadas columnas (`id`, `user_id`, `app_id`, `fcm_token`, `platform`, `updated_at`; sin `created_at`). Nunca se expone `fcm_token` al cliente.
- **Conector multi-proyecto `firebase-admin` (`src/lib/firebase/admin.ts`, `import "server-only"`):**
  - Instalado `firebase-admin` (oficial, Apache-2.0) y documentadas las 6 variables vacías en `.env.example` (`FIREBASE_TAXIYA_{PROJECT_ID,CLIENT_EMAIL,PRIVATE_KEY}` y `FIREBASE_KARRITO_{PROJECT_ID,CLIENT_EMAIL,PRIVATE_KEY}`) sin modificar `.env.local`.
  - Resuelve la clave Firebase leyendo `core.apps.config.firebase_key` (respaldo `TAXIYA` para las apps de TaxiYa o `app_id` normalizado a mayúsculas), lee `FIREBASE_<KEY>_{PROJECT_ID,CLIENT_EMAIL,PRIVATE_KEY}`, normaliza saltos `\n` / comillas en la clave PEM y reutiliza instancias nombradas de `firebase-admin/app` (`getApps()` / `initializeApp(..., projectKey)`).
  - Expone `getFirebaseConfigStatus(apps)` (sin secretos) y `getFirebaseMessagingForKey(firebaseKey)`. Verificada inicialización simultánea de `TAXIYA` y `KARRITO`.
- **Navegación (`src/components/layout/admin-drawer.tsx`):** agregado `Notificaciones` (`/notificaciones`, ícono `bell`) debajo de `Publicidad` en la navegación global preservando `?app=`.
- **Capa de datos y Server Actions (`src/modules/core/push-{types,schemas,queries}.ts` y `src/modules/core/actions/push.ts`):**
  - Resolución segura de audiencia en servidor: filtra `core.device_tokens` por aplicación, localidad (`core.profiles.default_locality_id`) y plan opcional (`core.app_memberships.subscription_tier`); excluye siempre `core.profiles.global_status = 'banned'`, `core.app_memberships.status = 'suspended'` y opcionalmente `taxiya.profiles.notify_promos = false` (activo por defecto); deduplica por `(app_id, fcm_token)`.
  - `previewPushAudienceAction`: protegida con `requireSuperadminOrThrow()`, devuelve solo conteos agregados, desglose por app y estado de credenciales Firebase.
  - `sendPushCampaignAction`: protegida con `requireSuperadminOrThrow()` + Zod (`title` 1–80, `body` 1–240, `data` JSON plano string-string). En `dryRun = true` guarda `status = 'dry_run'` sin llamar a FCM; en envío real agrupa por `firebaseKey`, despacha lotes de hasta 500 tokens con `sendEachForMulticast`, depura automáticamente de `core.device_tokens` los tokens rechazados con `messaging/registration-token-not-registered` o `messaging/invalid-registration-token` (`pruned_tokens`), registra la auditoría completa en `core.push_logs` y revalida `/notificaciones`.
- **Interfaz operativa (`/notificaciones` y `src/components/push/*`):**
  - Orden operativo Aurora Analytics: encabezado con `RefreshButton` -> 4 `MetricCard` (`Dispositivos registrados`, `Envíos realizados`, `Entregas exitosas (30 días)`, `Tokens depurados (30 días)`) -> compositor + vista previa móvil y panel de audiencia en vivo (`ConfirmationDialog` para envíos reales, ejecución directa en simulación y alerta ámbar por credenciales faltantes) -> historial `core.push_logs` en `DataTable` con buscador, filtro por estado, `Pagination`, vista móvil y `Modal` de detalle con JSON en `JetBrains Mono` -> gráfico compacto Apache ECharts de entregas frente a fallos al final.
- **Íconos agregados a `src/lib/design/icons.ts` (total 98 verificados en `rounded.css`, `0` faltantes):** `bell`, `send`, `flask`, `code`, `broom`, `smartphone`, `target` (y corregido `tag` a `fi-rr-tags`).

### Optimización de rendimiento en `/usuarios` y autenticación de sesión (completada el 2026-12-06)
- **Deduplicación por petición en `src/lib/auth/require-superadmin.ts`:** `verifySuperadminSession` envuelto con `cache()` de `react` para que `(protected)/layout.tsx` y las páginas hijas reutilicen la misma verificación de Supabase Auth y `core.profiles` dentro de una misma petición HTTP sin consultas repetidas.
- **Consultas paralelizadas y modo híbrido (`src/modules/core/users-queries.ts` y `src/modules/core/users-filter.ts`):**
  - `CLIENT_FILTER_THRESHOLD = 1000` compartido entre servidor y cliente; `getUsersList` consulta primero el conteo exacto de `core.profiles` en paralelo con catálogos livianos (`localities` y `apps`, reutilizando `preloadedApps` desde `usuarios/page.tsx`) y luego ejecuta perfiles y membresías en paralelo con `Promise.all` (sin seleccionar nunca `fcm_token`).
  - Cuando el total de perfiles es `<= 1000` (`mode: "client"`), carga una sola vez el listado liviano completo y `UsersWorkspace` realiza en cliente a 0 ms el filtrado (`q`, estado global, estado de membresía, plan, `cross`), el recálculo de las 3 tarjetas de `UsersMetricsStrip` y la paginación de 25 filas sin llamar a `router.replace` en cada tecla, sincronizando la barra de direcciones mediante `window.history.replaceState` para preservar URLs compartibles y ejecutando `router.refresh()` tras cada mutación (`InlineNameEditor`, `MembershipQuickPopover`, `AssignMembershipModal`, suspensión y baneo/reactivación).
  - Cuando el total supera `1000` perfiles (`mode: "server"`), mantiene automáticamente el filtrado y paginación en servidor con debounce reducido a `200 ms`.

### Auditoría anti-IA (`/impeccable`), migración de paleta/tipografía y landing `/landing` (completada el 2026-12-08)
- **Paleta operativa sobria y tipografías locales (`Instrument Sans` + `IBM Plex Mono`):**
  - Instalados `@fontsource-variable/instrument-sans` y `@fontsource/ibm-plex-mono` (desinstalados `@fontsource-variable/inter`, `@fontsource-variable/manrope` y `@fontsource-variable/jetbrains-mono`) y actualizados `src/app/layout.tsx`, `src/app/globals.css` y `src/lib/charts/aurora-themes.ts` + todos los componentes ECharts (`activity-chart`, `dau-sparkline`, `plans-donut-card`, `ads-performance-chart`, `karrito-analytics-section`, `localities-ranking-chart`, `push-delivery-chart`, `taxiya-trips-chart`).
  - Eliminados al 100% los hex violetas/morados (`#6657F5`, `#8B7CFF`, `#A99BFF`), degradados radiales de `/login` (`src/app/login/page.tsx`), barras con gradiente (`breakdown-card.tsx`), cabeceras con `linear-gradient` (`ads-summary-section.tsx`, `app-detail-view.tsx`, `user-detail-manager.tsx`), y sombras violetas con glow, reemplazados por la paleta grafito/pizarra + acento petróleo/esmeralda (`#0F6E6E` claro / `#2BB8A8` oscuro).
- **Eliminación de Spotlight halo, cajitas pastel y cards anidadas (sin cambiar ningún texto existente):**
  - `SpotlightSurface` (`src/components/aurora/motion/spotlight-surface.tsx`): eliminado el halo `radial-gradient` que seguía el cursor dejando una superficie limpia con borde.
  - `MetricCard`, `ChartCard`, `DataTable`, `EmptyState` (`compact`), `AdminDrawer` (pie de estado), `PushComposer`, `PushHistoryTable` (resumen en modal), `AppsManager`, `AppDetailView` (`Distribución de membresías`), `DriverReviewModal` y `SupportTicketsTab`: eliminadas las cajas pastel de íconos, sombras duplicadas sobre bordes y contenedores anidados de múltiples cards.
  - Pulido táctil móvil (`>= 44 px`) en `ThemeToggle` (`className` opcional), `/landing` (encabezado de una línea a 390px) y `/login` (`h-11` en inputs y botón `44x44` de mostrar contraseña).
- **Skill `design-taste-frontend` y landing pública `/landing`:**
  - `design-taste-frontend` (`tasteskill 2.5.1` de `Leonxlnx/taste-skill`) guardada en `.agents/skills/design-taste-frontend/SKILL.md`.
  - `src/proxy.ts`: eximida únicamente `/landing` (además de `/login` y `/api/`), preservando la protección completa de `/` y todo el panel interno.
  - Nuevos archivos: `src/app/landing/page.tsx` y `src/components/landing/{console-preview,architecture-diagram,modules-ledger}.tsx` implementando la presentación pública de Platform Admin con `app-frame` interactivo (`Resumen`, `TaxiYa`, `Karrito`, `Push FCM`), diagrama SVG `core` -> módulos, inventario filtrable, bloque de seguridad contrastado y atribución Flaticon, verificado en Chromium live (`1440x900` y `390x844`) y compilado como ruta estática `○ /landing`.

## Hoja de ruta por fases
- Fase 0 (completada el 2026-12-05): base del proyecto, skills, documentación en `.agents`, autenticación de superadmin y layout protegido.
- Fase 1 (completada el 2026-12-05): métricas globales, selector dinámico de aplicaciones, gestión de aplicaciones, localidades y visor de `sync_errors`.
- Fase 2 (completada el 2026-12-05): listado global de usuarios, ficha de detalle, suspensiones/baneos y administración de suscripciones con protección anti-autobloqueo.
- Fase 3 (completada el 2026-12-05): publicidad multi-aplicación, paquetes, anunciantes, campañas con compresión WebP menor a 80 KB en `core_public` y reportes para WhatsApp.
- Fase 3.5 (completada el 2026-12-05): refinamiento visual con `impeccable`, rediseño de gráficos en `/` y `/publicidad`, búsqueda en tiempo real y edición rápida en línea de nombres y membresías en `/usuarios`.
- **Plan de rediseño Aurora Analytics (Fases R0 a R5 — COMPLETADO el 2026-12-05):**
  - Fase R0 (completada el 2026-12-05): fundación de tokens Aurora Analytics, fuentes Fontsource locales, iconografía Flaticon `regular-rounded`, primitivas livianas de React Bits y motor modular Apache ECharts.
  - Fase R1 (completada el 2026-12-05): eliminación de sidebar fija, `AdminDrawer` con estado real del sistema y atribución Flaticon, barra superior y `/login` rediseñados, `sonner` global y biblioteca completa en `src/components/aurora/`.
  - Fase R2 (completada el 2026-12-05): rediseño integral de Resumen (`/`) con `MetricCard`, `CountUp`, sparkline DAU, bloque de publicidad 30d, evolución diaria y dona de planes en Apache ECharts, y desgloses de versiones/localidades.
  - Fase R3 (completada el 2026-12-05): rediseño integral de Usuarios (`/usuarios` y `/usuarios/[id]`) sobre `DataTable` en 5 columnas, buscador/filtros Aurora, edición rápida en línea, popovers/modales de membresía, `ConfirmationDialog` y notificaciones `sonner`.
  - Fase R4 (completada el 2026-12-05): rediseño de Aplicaciones (`/aplicaciones` y detalle `/aplicaciones/[id]`) con métricas reales enriquecidas y rediseño integral de Publicidad (`/publicidad`) con gráfico de doble eje Y en Apache ECharts, `finishCampaignAction` y pestañas sobre `DataTable`/`Modal`/`sonner`.
  - Fase R5 (completada el 2026-12-05): rediseño analítico de `/localidades` con ranking horizontal Apache ECharts, rediseño operativo de `/errores-sincronizacion` aprovechando `resolved_at`, desinstalación de `recharts`, limpieza de huérfanos y auditoría integral de las 6 secciones.
- **Fase 4 (módulos específicos y push FCM):**
  - Fase 4A (completada el 2026-12-05): módulo operativo de TaxiYa (`/taxiya`) con revisión de legajos privados (URLs firmadas 60 s), gestión de empresas con logos WebP, moderación de puntos de referencia y soporte priorizado por emergencias.
  - Fase 4B (completada el 2026-12-05): ajuste de orden en `/taxiya` (tablas arriba de gráficos) y módulo operativo de Karrito (`/karrito`) con configuración remota, monitoreo de IA en solo lectura, listas y analítica en Apache ECharts.
  - Fase 4C (completada el 2026-12-05): módulo centralizado de notificaciones push FCM multi-proyecto (`/notificaciones`) con audiencia segura en servidor, modo simulación, limpieza automática de tokens inválidos e historial auditable en `core.push_logs`.
- Fase 5: 14 días de operación en paralelo y baja de los paneles individuales anteriores.
- Auditoría visual anti-IA (`/impeccable`) + `design-taste-frontend` + `/landing` (completada el 2026-12-08): migración a paleta grafito/petróleo y fuentes `Instrument Sans` + `IBM Plex Mono`, eliminación de morados/degradados/spotlight/cards anidadas sin alterar textos existentes, y creación/validación en navegador de la landing pública `/landing`.
