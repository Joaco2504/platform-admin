import * as echarts from "echarts/core";
import {
  BarChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
  type BarSeriesOption,
  type HeatmapSeriesOption,
  type LineSeriesOption,
  type PieSeriesOption,
  type ScatterSeriesOption,
} from "echarts/charts";
import {
  DatasetComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
  type DatasetComponentOption,
  type GridComponentOption,
  type LegendComponentOption,
  type MarkLineComponentOption,
  type TitleComponentOption,
  type TooltipComponentOption,
  type VisualMapComponentOption,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type {
  ComposeOption,
  ECharts,
  EChartsInitOpts,
  SetOptionOpts,
} from "echarts/core";

let modulesRegistered = false;

export function ensureEChartsModules(): void {
  if (modulesRegistered) {
    return;
  }

  echarts.use([
    LineChart,
    BarChart,
    PieChart,
    ScatterChart,
    HeatmapChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    MarkLineComponent,
    TitleComponent,
    DatasetComponent,
    VisualMapComponent,
    CanvasRenderer,
  ]);

  modulesRegistered = true;
}

ensureEChartsModules();

export type AuroraChartOption = ComposeOption<
  | LineSeriesOption
  | BarSeriesOption
  | PieSeriesOption
  | ScatterSeriesOption
  | HeatmapSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | MarkLineComponentOption
  | TitleComponentOption
  | DatasetComponentOption
  | VisualMapComponentOption
>;

export { echarts };
export type { ECharts, EChartsInitOpts, SetOptionOpts };
