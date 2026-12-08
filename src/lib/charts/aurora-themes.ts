import { echarts, ensureEChartsModules } from "@/lib/charts/echarts-setup";

export const AURORA_THEME_LIGHT = "auroraLight" as const;
export const AURORA_THEME_DARK = "auroraDark" as const;

export type AuroraThemeName =
  | typeof AURORA_THEME_LIGHT
  | typeof AURORA_THEME_DARK;

const FONT_DISPLAY =
  '"Instrument Sans Variable", "Instrument Sans", ui-sans-serif, system-ui, sans-serif';
const FONT_SANS =
  '"Instrument Sans Variable", "Instrument Sans", ui-sans-serif, system-ui, sans-serif';
const FONT_MONO =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export const AURORA_CHART_PALETTE = {
  light: {
    background: "#F6F7F6",
    surface: "#FFFFFF",
    surfaceSecondary: "#EEF1F0",
    text: "#11191A",
    textSecondary: "#526063",
    border: "#DCE2E0",
    splitLine: "rgba(17, 25, 26, 0.08)",
    axisPointer: "rgba(15, 110, 110, 0.35)",
    primary: "#0F6E6E",
    primarySecondary: "#159488",
    turquoise: "#169873",
    amber: "#C97A16",
    info: "#1E6FA8",
    success: "#15845E",
    warning: "#C97A16",
    error: "#C83A4E",
    series: [
      "#0F6E6E",
      "#169873",
      "#C97A16",
      "#1E6FA8",
      "#159488",
      "#15845E",
      "#D99126",
      "#C83A4E",
    ],
    tooltipShadow: "0 10px 24px -8px rgba(17, 25, 26, 0.12)",
  },
  dark: {
    background: "#0D1214",
    surface: "#141B1E",
    surfaceSecondary: "#1B2428",
    text: "#F1F5F4",
    textSecondary: "#93A4A8",
    border: "#273338",
    splitLine: "rgba(241, 245, 244, 0.08)",
    axisPointer: "rgba(43, 184, 168, 0.45)",
    primary: "#2BB8A8",
    primarySecondary: "#1B8F83",
    turquoise: "#38C99A",
    amber: "#E8A44A",
    info: "#5BA9E0",
    success: "#34C38F",
    warning: "#E8A44A",
    error: "#F06D7E",
    series: [
      "#2BB8A8",
      "#38C99A",
      "#E8A44A",
      "#5BA9E0",
      "#1B8F83",
      "#34C38F",
      "#E8B86B",
      "#F06D7E",
    ],
    tooltipShadow: "0 12px 28px -8px rgba(0, 0, 0, 0.58)",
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
