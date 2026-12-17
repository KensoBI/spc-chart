import { useLayoutEffect } from 'react';
import { AbsoluteTimeRange } from '@grafana/data';
import { UPlotConfigBuilder } from '@grafana/ui';

export function TimeZoom({
  config,
  onZoom,
}: {
  config: UPlotConfigBuilder;
  onZoom: (range: AbsoluteTimeRange) => void;
}) {
  useLayoutEffect(() => {
    config.addHook('setSelect', (plot) => {
      const event = plot.cursor.event;
      const { left, width } = plot.select;
      if (event && !event.ctrlKey && !event.metaKey && width >= 5) {
        onZoom({ from: plot.posToVal(left, 'x'), to: plot.posToVal(left + width, 'x') });
      }
      plot.setSelect({ left: 0, top: 0, width: 0, height: 0 }, false);
    });
    config.setCursor({
      bind: {
        dblclick: (plot) => (event) => {
          if (!event.ctrlKey && !event.metaKey) {
            const { min, max } = plot.scales.x;
            if (min != null && max != null) {
              const pad = (max - min) / 2;
              onZoom({ from: min - pad, to: max + pad });
            }
          }
          return null;
        },
      },
    });
  }, [config, onZoom]);
  return null;
}
