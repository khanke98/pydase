import React, { useState, useRef, useEffect } from 'react';
import Plotly from 'plotly.js';
import { Card, Collapse } from 'react-bootstrap';
import { ChevronDown, ChevronRight } from 'react-bootstrap-icons';
import { DocStringComponent } from './DocStringComponent';
import useRenderCount from '../hooks/useRenderCount';

// Define the shape of a single line/trace
interface TraceData {
  x: number[];
  y: number[];
  name: string;
  mode?: string; // e.g., 'lines', 'markers', 'lines+markers'
  type?: string; // e.g., 'scatter', 'bar'
  marker?: { color?: string };
}

interface MultiLinePlotProps {
  traces: TraceData[]; 
  title?: string;
  xaxis_title?: string;
  yaxis_title?: string;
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
    displayName = 'Multi-Line Plot',
    docString = null,
    id = 'multilineplot'
  } = props;
  
  const renderCount = useRenderCount();
  const [open, setOpen] = useState(true);
  const plotDivRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef(false);
  const [error, setError] = useState<string | null>(null);

  // Helper function to check if we can use extendTraces
  const canUseExtendTraces = (prevTraces: TraceData[], newTraces: TraceData[]): boolean => {
    if (!prevTraces || prevTraces.length !== newTraces.length) {
      return false;
    }
    
    // Check if all traces have same names and only data length changed
    for (let i = 0; i < prevTraces.length; i++) {
      if (prevTraces[i].name !== newTraces[i].name) {
        return false;
      }
      // Only allow extend if new data is longer (appending case)
      if (newTraces[i].x.length < prevTraces[i].x.length) {
        return false;
      }
      // Check if the old data is a prefix of the new data (simple append)
      const prevXLen = prevTraces[i].x.length;
      const prevYLen = prevTraces[i].y.length;
      
      if (prevXLen === 0 || prevYLen === 0) {
        continue;
      }
      
      // If lengths are the same, no new data to extend
      if (newTraces[i].x.length === prevXLen) {
        return false;
      }
    }
    
    return true;
  };

  // Helper function to extract only the new data points
  const getExtendData = (prevTraces: TraceData[], newTraces: TraceData[]) => {
    const newData: { x: number[][], y: number[][] } = { x: [], y: [] };
    const traceIndices: number[] = [];
    
    for (let i = 0; i < newTraces.length; i++) {
      const prevLen = prevTraces[i].x.length;
      const newXData = newTraces[i].x.slice(prevLen);
      const newYData = newTraces[i].y.slice(prevLen);
      
      if (newXData.length > 0) {
        newData.x.push(newXData);
        newData.y.push(newYData);
        traceIndices.push(i);
      }
    }
    
    return { newData, traceIndices };
  };

  // Log for debugging
  console.log('MultiLinePlot render:', { 
    traces, 
    tracesLength: traces?.length,
    tracesType: typeof traces,
    tracesIsArray: Array.isArray(traces),
    firstTrace: traces && traces.length > 0 ? traces[0] : 'no first trace'
  });

  // Keep track of previous trace data to detect if we should use extendTraces
  const prevTracesRef = useRef<TraceData[]>([]);

  useEffect(() => {
    if (!plotDivRef.current || !open) return;

    // Use traces if available, otherwise fall back to demo data
    const plotData = (traces && traces.length > 0) ? traces : [
      {
        x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        y: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
        name: 'Demo Trace 1',
        mode: 'lines+markers',
        type: 'scatter',
        marker: { color: 'blue' }
      },
      {
        x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        y: [5, 8, 6, 9, 7, 10, 8, 11, 9, 12],
        name: 'Demo Trace 2',
        mode: 'lines+markers',
        type: 'scatter',
        marker: { color: 'red' }
      }
    ];

    const layout: Partial<Plotly.Layout> = {
      title: { text: title || 'Multi-Line Real-time Plot' },
      xaxis: { title: { text: xaxis_title || 'Time / Index' } },
      yaxis: { title: { text: yaxis_title || 'Amplitude' } },
      autosize: true,
      margin: { t: 40, l: 50, r: 20, b: 40 },
      legend: { orientation: 'h', y: -0.2 }
    };

    const config: Partial<Plotly.Config> = {
      responsive: true
    };

    if (!isInitialized.current) {
      // First render: create the plot
      Plotly.newPlot(plotDivRef.current, plotData as any, layout, config)
        .then(() => {
          isInitialized.current = true;
          prevTracesRef.current = plotData;
          setError(null);
        })
        .catch((err) => {
          console.error('Error creating plot:', err);
          setError(`Failed to create plot: ${err.message}`);
        });
    } else {
      // Check if we can use extendTraces for better performance
      const canUseExtend = canUseExtendTraces(prevTracesRef.current, plotData);
      
      if (canUseExtend) {
        // Use extendTraces for appending new data points (much faster)
        const { newData, traceIndices } = getExtendData(prevTracesRef.current, plotData);
        
        if (newData.x && newData.x.length > 0) {
          Plotly.extendTraces(plotDivRef.current, newData, traceIndices)
            .then(() => {
              prevTracesRef.current = plotData;
            })
            .catch((err) => {
              console.error('Error extending traces:', err);
              // Fallback to react if extend fails
              if (plotDivRef.current) {
                Plotly.react(plotDivRef.current, plotData as any, layout, config)
                .then(() => {
                  prevTracesRef.current = plotData;
                })
                .catch((err2) => {
                  console.error('Error updating plot:', err2);
                  setError(`Failed to update plot: ${err2.message}`);
                });
              }
            });
        }
      } else {
        // Use react() for full updates when data structure changes
        Plotly.react(plotDivRef.current, plotData as any, layout, config)
          .then(() => {
            prevTracesRef.current = plotData;
          })
          .catch((err) => {
            console.error('Error updating plot:', err);
            setError(`Failed to update plot: ${err.message}`);
          });
      }
    }
  }, [traces, title, xaxis_title, yaxis_title, open]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (plotDivRef.current && isInitialized.current) {
        Plotly.purge(plotDivRef.current);
      }
    };
  }, []);

  return (
    <div className="component multiLinePlotComponent" id={id} style={{ width: '100%', minWidth: '600px' }}>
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
              <p>Render count: {renderCount}</p>
            )}
            {error && (
              <div style={{ color: 'red', padding: '10px', backgroundColor: '#fee' }}>
                {error}
              </div>
            )}
            <div 
              ref={plotDivRef} 
              style={{ width: '100%', height: '100%', minHeight: '450px' }}
            />
          </Card.Body>
        </Collapse>
      </Card>
    </div>
  );
});

MultiLinePlot.displayName = 'MultiLinePlot';