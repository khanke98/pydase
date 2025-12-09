import React, { useState, useRef, useEffect } from 'react';
import * as echarts from 'echarts';
import type { ECharts } from 'echarts';
import { Card, Collapse } from 'react-bootstrap';
import { ChevronDown, ChevronRight } from 'react-bootstrap-icons';
import { DocStringComponent } from './DocStringComponent';
import useRenderCount from '../hooks/useRenderCount';
import {
  convertTracesToEChartsOption,
  type TraceData,
  type CursorData,
} from '../utils/echartsUtils';

interface MultiLinePlotProps {
  traces: TraceData[];
  title?: string;
  xaxis_title?: string;
  yaxis_title?: string;
  xlim?: [number | null, number | null];
  ylim?: [number | null, number | null];
  cursors?: CursorData[];
  displayName?: string;
  docString?: string | null;
  id?: string;
}

export const MultiLinePlot = React.memo((props: MultiLinePlotProps) => {
  const {
    traces,
    title,
    xaxis_title,
    yaxis_title,
    xlim,
    ylim,
    cursors,
    displayName = 'Multi-Line Plot',
    docString = null,
    id = 'multilineplot',
  } = props;

  const renderCount = useRenderCount();
  const [open, setOpen] = useState(true);
  const chartDivRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<ECharts | null>(null);
  const prevTracesRef = useRef<TraceData[]>([]);
  const [error, setError] = useState<string | null>(null);

  console.log('MultiLinePlot render (ECharts):', {
    traces,
    tracesLength: traces?.length,
    firstTrace: traces && traces.length > 0 ? traces[0] : 'no trace',
    xlim,
    ylim,
    cursors,
  });

  // Initialize or update chart
  useEffect(() => {
    if (!chartDivRef.current || !open) return;

    // Only render if we have actual trace data
    if (!traces || traces.length === 0) {
      // Clear chart if it exists
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
        prevTracesRef.current = [];
      }
      return;
    }

    try {
      const plotData: TraceData[] = traces;

      // Initialize chart if not yet created
      if (!chartInstanceRef.current) {
        console.log('ECharts: Initializing new chart');
        chartInstanceRef.current = echarts.init(chartDivRef.current);
        const option = convertTracesToEChartsOption(
          plotData,
          title,
          xaxis_title,
          yaxis_title,
          xlim,
          ylim,
          cursors
        );
        chartInstanceRef.current.setOption(option);
        prevTracesRef.current = plotData;
        setError(null);
      } else {
        // TEMPORARY: Force full updates to debug
        console.log('ECharts: Full update (forced for debugging)');
        const option = convertTracesToEChartsOption(
          plotData,
          title,
          xaxis_title,
          yaxis_title,
          xlim,
          ylim,
          cursors
        );
        chartInstanceRef.current.setOption(option, { notMerge: true });
        prevTracesRef.current = plotData;
        
        /* // Original append logic - commented out for debugging
        const canAppend = detectAppendUpdate(prevTracesRef.current, plotData);
        if (canAppend) {
          // Append new data points efficiently
          const appendData = getAppendData(prevTracesRef.current, plotData);
          
          console.log('ECharts: Appending data', appendData);
          
          appendData.forEach(({ seriesIndex, data }) => {
            if (data.length > 0) {
              chartInstanceRef.current?.appendData({
                seriesIndex,
                data,
              });
            }
          });

          // Update title if changed
          const currentOption = chartInstanceRef.current.getOption() as any;
          const currentTitle = currentOption?.title?.[0]?.text;
          if (title !== currentTitle) {
            chartInstanceRef.current.setOption({
              title: { text: title },
            }, { replaceMerge: ['title'] });
          }

          prevTracesRef.current = plotData;
        } else {
          // Full update when structure changes
          console.log('ECharts: Full update (not append compatible)');
          const option = convertTracesToEChartsOption(
            plotData,
            title,
            xaxis_title,
            yaxis_title
          );
          chartInstanceRef.current.setOption(option, { notMerge: true });
          prevTracesRef.current = plotData;
        }
        */
      }
    } catch (err: any) {
      console.error('ECharts error:', err);
      setError(`Chart error: ${err.message}`);
    }
  }, [traces, title, xaxis_title, yaxis_title, xlim, ylim, cursors, open]);

  // Handle resize
  useEffect(() => {
    if (!chartInstanceRef.current) return;

    const resizeObserver = new ResizeObserver(() => {
      chartInstanceRef.current?.resize();
    });

    if (chartDivRef.current) {
      resizeObserver.observe(chartDivRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className="component multiLinePlotComponent"
      id={id}
      style={{ width: '100%', minWidth: '600px' }}
    >
      <Card>
        <Card.Header
          onClick={() => setOpen(!open)}
          style={{ cursor: 'pointer' }}
        >
          {displayName}
          <DocStringComponent docString={docString} />
          {open ? <ChevronDown /> : <ChevronRight />}
        </Card.Header>
        <Collapse in={open}>
          <Card.Body style={{ minHeight: '500px' }}>
            {process.env.NODE_ENV === 'development' && (
              <p>Render count: {renderCount} (ECharts)</p>
            )}
            {error && (
              <div
                style={{
                  color: 'red',
                  padding: '10px',
                  backgroundColor: '#fee',
                }}
              >
                {error}
              </div>
            )}
            {(!traces || traces.length === 0) ? (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                height: '450px',
                color: '#999'
              }}>
                No data to display
              </div>
            ) : (
              <div
                ref={chartDivRef}
                style={{ width: '100%', height: '450px' }}
              />
            )}
          </Card.Body>
        </Collapse>
      </Card>
    </div>
  );
});

MultiLinePlot.displayName = 'MultiLinePlot';