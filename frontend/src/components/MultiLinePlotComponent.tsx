import React, { useState } from 'react';
import Plot from 'react-plotly.js';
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

  // Log for debugging
  console.log('MultiLinePlot render:', { 
    traces, 
    tracesLength: traces?.length,
    tracesType: typeof traces,
    tracesIsArray: Array.isArray(traces),
    firstTrace: traces && traces.length > 0 ? traces[0] : 'no first trace'
  });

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
            <Plot
              data={plotData as any}
              layout={{
                title: { text: title || 'Multi-Line Real-time Plot' },
                xaxis: { title: { text: xaxis_title || 'Time / Index' } },
                yaxis: { title: { text: yaxis_title || 'Amplitude' } },
                autosize: true,
                margin: { t: 40, l: 50, r: 20, b: 40 },
                legend: { orientation: 'h', y: -0.2 }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%', minHeight: '450px' }}
              config={{ responsive: true }}
            />
          </Card.Body>
        </Collapse>
      </Card>
    </div>
  );
});

MultiLinePlot.displayName = 'MultiLinePlot';