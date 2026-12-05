import { echarts, ensureEChartsModules } from "@/lib/charts/echarts-setup";

export const AURORA_THEME_LIGHT = "auroraLight" as const;
export const AURORA_THEME_DARK = "auroraDark" as const;

export type AuroraThemeName =
  | typeof AURORA_THEME_LIGHT
  | typeof AURORA_THEME_DARK;

const FONT_DISPLAY =
  '"Manrope Variable", "Manrope", ui-sans-serif, system-ui, sans-serif';
const FONT_SANS =
  '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif';
const FONT_MONO =
  '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export const AURORA_CHART_PALETTE = {
  light: {
    background: "#F5F4FF",
    surface: "#FFFFFF",
    surfaceSecondary: "#F0EFFB",
    text: "#18213B",
    textSecondary: "#64718B",
    border: "#E3E3F2",
    splitLine: "rgba(24, 33, 59, 0.07)",
    axisPointer: "rgba(102, 87, 245, 0.35)",
    primary: "#6657F5",
    primarySecondary: "#A99BFF",
    turquoise: "#20C9A7",
    amber: "#FF9F43",
    info: "#2797E8",
    success: "#20B987",
    warning: "#F4A340",
    error: "#E65C70",
    series: [
      "#6657F5",
      "#20C9A7",
      "#FF9F43",
      "#2797E8",
      "#A99BFF",
      "#20B987",
      "#F4A340",
      "#E65C70",
    ],
    tooltipShadow: "0 10px 24px -8px rgba(24, 33, 59, 0.14)",
  },
  dark: {
    background: "#0B1020",
    surface: "#151D31",
    surfaceSecondary: "#1B2740",
    text: "#F4F7FF",
    textSecondary: "#9AAAC5",
    border: "#293650",
    splitLine: "rgba(244, 247, 255, 0.08)",
    axisPointer: "rgba(139, 124, 255, 0.45)",
    primary: "#8B7CFF",
    primarySecondary: "#6657F5",
    turquoise: "#20D9C2",
    amber: "#FFB454",
    info: "#38A9F5",
    success: "#32D6A2",
    warning: "#FFC06B",
    error: "#FF7185",
    series: [
      "#8B7CFF",
      "#20D9C2",
      "#FFB454",
      "#38A9F5",
      "#6657F5",
      "#32D6A2",
      "#FFC06B",
      "#FF7185",
    ],
    tooltipShadow: "0 12px 28px -8px rgba(4, 7, 16, 0.62)",
  },
} as const;

type ThemeTokens =
  | (typeof AURORA_CHART_PALETTE)["light"]
  | (typeof AURORA_CHART_PALETTE)["dark"];

function buildAuroraTheme(tokens: ThemeTokens) {
  return {
    color: [...tokens.series],
    backgroundColor: "transparent",
    textStyle: {
      fontFamily: FONT_SANS,
      color: tokens.text,
      fontSize: 12,
    },
    title: {
      textStyle: {
        fontFamily: FONT_DISPLAY,
        color: tokens.text,
        fontWeight: 700,
        fontSize: 15,
      },
      subtextStyle: {
        fontFamily: FONT_SANS,
        color: tokens.textSecondary,
        fontSize: 12,
      },
    },
    grid: {
      top: 24,
      right: 16,
      bottom: 28,
      left: 12,
      containLabel: true,
    },
    tooltip: {
      backgroundColor: tokens.surface,
      borderColor: tokens.border,
      borderWidth: 1,
      padding: [10, 12],
      textStyle: {
        fontFamily: FONT_SANS,
        color: tokens.text,
        fontSize: 12,
      },
      extraCssText: `box-shadow: ${tokens.tooltipShadow}; border-radius: 10px; font-variant-numeric: tabular-nums;`,
      axisPointer: {
        lineStyle: {
          color: tokens.axisPointer,
          width: 1,
          type: "dashed",
        },
        crossStyle: {
          color: tokens.axisPointer,
          width: 1,
          type: "dashed",
        },
        shadowStyle: {
          color: tokens.splitLine,
        },
      },
    },
    legend: {
      icon: "circle",
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 14,
      textStyle: {
        fontFamily: FONT_SANS,
        color: tokens.textSecondary,
        fontSize: 12,
      },
      inactiveColor: tokens.border,
    },
    categoryAxis: {
      axisLine: {
        show: true,
        lineStyle: {
          color: tokens.border,
          width: 1,
        },
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        show: true,
        color: tokens.textSecondary,
        fontFamily: FONT_SANS,
        fontSize: 11,
        margin: 10,
      },
      splitLine: {
        show: false,
      },
      splitArea: {
        show: false,
      },
    },
    valueAxis: {
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        show: true,
        color: tokens.textSecondary,
        fontFamily: FONT_MONO,
        fontSize: 11,
        margin: 10,
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: tokens.splitLine,
          width: 1,
          type: "dashed",
        },
      },
      splitArea: {
        show: false,
      },
    },
    timeAxis: {
      axisLine: {
        show: true,
        lineStyle: {
          color: tokens.border,
          width: 1,
        },
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        show: true,
        color: tokens.textSecondary,
        fontFamily: FONT_SANS,
        fontSize: 11,
        margin: 10,
      },
      splitLine: {
        show: false,
      },
    },
    line: {
      smooth: 0.25,
      symbol: "circle",
      symbolSize: 6,
      showSymbol: false,
      lineStyle: {
        width: 2.25,
      },
    },
    bar: {
      barMaxWidth: 28,
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
      },
    },
    pie: {
      itemStyle: {
        borderColor: tokens.surface,
        borderWidth: 2,
      },
      label: {
        color: tokens.text,
        fontFamily: FONT_SANS,
        fontSize: 12,
      },
    },
    scatter: {
      symbolSize: 9,
      itemStyle: {
        opacity: 0.85,
      },
    },
    heatmap: {
      itemStyle: {
        borderColor: tokens.surface,
        borderWidth: 2,
        borderRadius: 4,
      },
    },
    visualMap: {
      inRange: {
        color: [tokens.surfaceSecondary, tokens.primarySecondary, tokens.primary],
      },
      textStyle: {
        fontFamily: FONT_MONO,
        color: tokens.textSecondary,
        fontSize: 11,
      },
    },
    markLine: {
      symbol: ["none", "none"],
      label: {
        fontFamily: FONT_MONO,
        color: tokens.textSecondary,
        fontSize: 11,
      },
      lineStyle: {
        color: tokens.textSecondary,
        type: "dashed",
        width: 1,
      },
    },
  };
}

export const auroraLightTheme = buildAuroraTheme(AURORA_CHART_PALETTE.light);
export const auroraDarkTheme = buildAuroraTheme(AURORA_CHART_PALETTE.dark);

let themesRegistered = false;

export function ensureAuroraThemes(): void {
  ensureEChartsModules();

  if (themesRegistered) {
    return;
  }

  echarts.registerTheme(AURORA_THEME_LIGHT, auroraLightTheme);
  echarts.registerTheme(AURORA_THEME_DARK, auroraDarkTheme);
  themesRegistered = true;
}

ensureAuroraThemes();
