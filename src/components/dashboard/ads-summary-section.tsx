"use client";

import Link from "next/link";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { CountUp } from "@/components/aurora/motion/count-up";
import { FadeContent } from "@/components/aurora/motion/animated-content";
import type { AppIconName } from "@/lib/design/icons";
import { formatIntegerAR } from "@/modules/core/formatters";
import type { DashboardAds30d } from "@/modules/core/types";

interface AdsSummarySectionProps {
  ads: DashboardAds30d;
  appId: string | null;
}

interface AdsMetricItem {
  key: string;
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  icon: AppIconName;
  iconClasses: string;
}

export function AdsSummarySection({ ads, appId }: AdsSummarySectionProps) {
  const baseAdsHref = appId
    ? `/publicidad?app=${encodeURIComponent(appId)}`
    : "/publicidad";
  const expiringHref = appId
    ? `/publicidad?app=${encodeURIComponent(appId)}&tab=campanas&expiring=1`
    : "/publicidad?tab=campanas&expiring=1";

  const expiringCount = ads.expiring_in_5_days;

  const items: AdsMetricItem[] = [
    {
      key: "impressions",
      label: "Impresiones",
      value: ads.impressions,
      icon: "eye",
      iconClasses:
        "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary",
    },
    {
      key: "clicks",
      label: "Clics",
      value: ads.clicks,
      icon: "click",
      iconClasses:
        "bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
    },
    {
      key: "ctr",
      label: "CTR",
      value: ads.ctr_pct,
      decimals: 2,
      suffix: "%",
      icon: "trendUp",
      iconClasses:
        "bg-[color-mix(in_srgb,var(--aurora-info)_14%,transparent)] text-[#1267A8] dark:text-[#38A9F5]",
    },
    {
      key: "revenue",
      label: "Ingresos activos",
      value: ads.active_revenue_usd,
      decimals: 2,
      prefix: "US$ ",
      icon: "dollar",
      iconClasses:
        "bg-[color-mix(in_srgb,var(--aurora-amber)_16%,transparent)] text-[#9F5504] dark:text-[#FFB454]",
    },
  ];

  return (
    <FadeContent>
      <section
        aria-label="Publicidad en los últimos 30 días"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-sm)]"
      >
        {/* Cabecera destacada con tinte suave Aurora */}
        <div
          className="flex flex-col gap-3 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          style={{
            backgroundImage:
              "linear-gradient(90deg, color-mix(in srgb, var(--aurora-primary) 7%, var(--card)), color-mix(in srgb, var(--aurora-turquoise) 5%, var(--card)))",
          }}
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary">
              <AppIcon name="megaphone" size="md" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                Publicidad en los últimos 30 días
              </h2>
              <p className="text-xs text-muted-foreground">
                Rendimiento acumulado e ingresos mensuales vigentes de campañas
                activas.
              </p>
            </div>
          </div>

          <Link
            href={baseAdsHref}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:self-center"
          >
            <span>Abrir publicidad</span>
            <AppIcon name="chevronRight" size="xs" />
          </Link>
        </div>

        {/* 4 indicadores en grilla con separadores limpios */}
        <dl className="grid grid-cols-1 divide-y divide-border/80 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex items-start justify-between gap-3 px-5 py-5 sm:px-6"
            >
              <div className="min-w-0 space-y-1.5">
                <dt className="text-xs font-semibold text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  <CountUp
                    to={item.value}
                    decimals={item.decimals}
                    prefix={item.prefix}
                    suffix={item.suffix}
                  />
                </dd>
              </div>
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  item.iconClasses
                )}
              >
                <AppIcon name={item.icon} size="sm" />
              </span>
            </div>
          ))}
        </dl>

        {/* Franja de estado de vencimientos próximos */}
        {expiringCount > 0 ? (
          <div className="flex flex-col gap-3 border-t border-[color-mix(in_srgb,var(--aurora-warning)_36%,var(--border))] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,var(--card))] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#8C4E04] dark:text-[#FFC06B]">
              <AppIcon name="alertTriangle" size="sm" />
              <span className="tabular-nums">
                {expiringCount === 1
                  ? "1 campaña vence en los próximos 5 días."
                  : `${formatIntegerAR(expiringCount)} campañas vencen en los próximos 5 días.`}
              </span>
            </div>

            <Link
              href={expiringHref}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-[color-mix(in_srgb,var(--aurora-warning)_45%,transparent)] bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:self-center"
            >
              <span>Ver vencimientos</span>
              <AppIcon name="chevronRight" size="xs" />
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 border-t border-border/80 bg-secondary/35 px-5 py-3 text-xs text-muted-foreground sm:px-6">
            <AppIcon
              name="checkCircle"
              size="sm"
              className="text-[var(--aurora-success)]"
            />
            <span>No hay campañas por vencer en los próximos 5 días.</span>
          </div>
        )}
      </section>
    </FadeContent>
  );
}
