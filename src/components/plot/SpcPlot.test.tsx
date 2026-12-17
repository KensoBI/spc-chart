import React from 'react';
import { dateTime, FieldType, makeTimeRange, toDataFrame } from '@grafana/data';
import { LegendDisplayMode } from '@grafana/schema';

import { SpcPlot } from './SpcPlot';

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: (node: React.ReactNode) => string }>(
  'react-dom/server'
);

jest.mock('@grafana/ui', () => {
  const actual = jest.requireActual('@grafana/ui');
  return {
    ...actual,
    TimeSeries: undefined,
    GraphNG: undefined,
    ZoomPlugin: undefined,
    buildScaleKey: undefined,
    preparePlotFrame: undefined,
    VizLayout: ({ children }: { children: (w: number, h: number) => React.ReactNode }) => children(640, 320),
    UPlotChart: ({ children }: React.PropsWithChildren) => children,
  };
});

it('prepares time series and supplies overlays with the configured plot and aligned rows', () => {
  const frame = toDataFrame({
    fields: [
      { name: 'time', type: FieldType.time, values: [1000, 2000] },
      { name: 'measurement', type: FieldType.number, values: [6, 9] },
    ],
  });
  const overlay = jest.fn(() => null);
  renderToStaticMarkup(
    <SpcPlot
      frames={[frame]}
      timeRange={makeTimeRange(dateTime(1000), dateTime(2000))}
      timeZone={['utc']}
      width={640}
      height={320}
      legend={{ showLegend: false, displayMode: LegendDisplayMode.Hidden, placement: 'bottom', calcs: [] }}
    >
      {overlay}
    </SpcPlot>
  );
  expect(overlay).toHaveBeenCalledWith(
    expect.objectContaining({ addHook: expect.any(Function) }),
    expect.objectContaining({
      fields: [expect.objectContaining({ values: [1000, 2000] }), expect.objectContaining({ values: [6, 9] })],
    })
  );
});
