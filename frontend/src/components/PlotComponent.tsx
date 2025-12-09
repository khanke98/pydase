import React, { useState, useRef, useEffect } from 'react';
import * as echarts from 'echarts';
import type { ECharts } from 'echarts';
import { Card, Collapse } from 'react-bootstrap';
import { ChevronDown, ChevronRight } from 'react-bootstrap-icons';
import { DocStringComponent } from './DocStringComponent';
import {
  convertTracesToEChartsOption,
  type TraceData,
  type CursorData,
} from '../utils/echartsUtils';

interface PlotProps {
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

export const Plot = React.memo((props: PlotProps) => {
  const {
    traces,
    title,
    xaxis_title,
    yaxis_title,
    xlim,
    ylim,
    cursors,
    displayName = 'Plot',
    docString = null,
    id = 'plot',
  } = props;

  const [open, setOpen] = useState(true);
  const chartDivRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<ECharts | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!chartDivRef.current || !open) return;

    if (!traces || traces.length === 0) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
      return;
    }

    try {
      if (!chartInstanceRef.current) {
        chartInstanceRef.current = echarts.init(chartDivRef.current);
      }

      const option = convertTracesToEChartsOption(
        traces,
        title,
        xaxis_title,
        yaxis_title,
        xlim,
        ylim,
        cursors
      );
      chartInstanceRef.current.setOption(option, { notMerge: true });
      setError(null);
    } catch (err: any) {
      console.error('ECharts error:', err);
      setError(`Chart error: ${err.message}`);
    }
  }, [traces, title, xaxis_title, yaxis_title, xlim, ylim, cursors, open]);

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
      className="component plotComponent"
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

Plot.displayName = 'Plot';
