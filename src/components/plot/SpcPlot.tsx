import React, { useMemo } from 'react';
import { DataFrame, FieldMatcherID, FieldType, TimeRange, fieldMatchers } from '@grafana/data';
import { VizLegendOptions } from '@grafana/schema';
import { PlotLegend, UPlotChart, UPlotConfigBuilder, VizLayout, usePanelContext, useTheme2 } from '@grafana/ui';
import type { AlignedData } from 'uplot';

import { XYFieldMatchers } from '../../utils/preparePlotFrame';
import { preparePlotConfigBuilder } from './plotConfig';
import { preparePlotFrame as prepareTimeFrame } from './timeFrame';

interface Props {
  frames: DataFrame[];
  timeRange: TimeRange;
  timeZone: string[];
  width: number;
  height: number;
  legend: VizLegendOptions;
  preparePlotFrame?: (frames: DataFrame[], matchers: XYFieldMatchers, range: TimeRange) => DataFrame | null;
  children: (config: UPlotConfigBuilder, frame: DataFrame) => React.ReactNode;
}

const matchers = {
  x: fieldMatchers.get(FieldMatcherID.firstTimeField).get({}),
  y: fieldMatchers.get(FieldMatcherID.byTypes).get(new Set([FieldType.number, FieldType.enum])),
};

export function SpcPlot({
  frames,
  timeRange,
  timeZone,
  width,
  height,
  legend,
  preparePlotFrame = prepareTimeFrame,
  children,
}: Props) {
  const theme = useTheme2();
  const { sync } = usePanelContext();
  const plot = useMemo(() => {
    const frame = preparePlotFrame(frames, matchers, timeRange);
    if (!frame) {
      return null;
    }
    const config = preparePlotConfigBuilder({
      frame,
      allFrames: frames,
      theme,
      timeZones: timeZone,
      getTimeRange: () => timeRange,
      sync,
    });
    return { frame, config, data: config.prepData!([frame]) as AlignedData };
  }, [frames, preparePlotFrame, timeRange, timeZone, theme, sync]);
  if (!plot) {
    return null;
  }
  const showLegend =
    legend.showLegend &&
    plot.config.getSeries().some(({ props }) => {
      const origin = props.dataFrameFieldIndex;
      const field = origin && frames[origin.frameIndex]?.fields[origin.fieldIndex];
      return field && !field.config.custom?.hideFrom?.legend;
    });
  const plotLegend = showLegend ? <PlotLegend data={frames} config={plot.config} {...legend} /> : null;
  return (
    <VizLayout width={width} height={height} legend={plotLegend}>
      {(plotWidth, plotHeight) => (
        <UPlotChart config={plot.config} data={plot.data} width={plotWidth} height={plotHeight}>
          {children(plot.config, plot.frame)}
        </UPlotChart>
      )}
    </VizLayout>
  );
}
