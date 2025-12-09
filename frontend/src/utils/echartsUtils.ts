import type { EChartsOption } from 'echarts';

export interface TraceData {
  x?: number[];
  y?: number[];
  name: string;
  mode?: string;
  type?: string;
  marker?: { color?: string };
}

export interface AxisLimits {
  min: number | null;
  max: number | null;
}

export interface CursorData {
  name: string;
  type: 'vertical' | 'horizontal';
  position: number;
  color?: string;
  line_width?: number;
  line_style?: string;
}

function convertLineStyleToECharts(style: string): 'solid' | 'dashed' | 'dotted' {
  if (style === 'dashed' || style === 'dotted') {
    return style;
  }
  return 'solid';
}

export function convertTracesToEChartsOption(
  traces: TraceData[],
  title?: string,
  xAxisTitle?: string,
  yAxisTitle?: string,
  xlim?: [number | null, number | null],
  ylim?: [number | null, number | null],
  cursors?: CursorData[]
): EChartsOption {
  const series: any[] = traces.map((trace) => {
    if (trace.type === 'histogram') {
      // Histogram with pre-computed bin centers (x) and counts (y)
      return {
        name: trace.name,
        type: 'bar' as const,
        data: (trace.x || []).map((xVal, idx) => [xVal, (trace.y || [])[idx]]),
        itemStyle: {
          color: trace.marker?.color || '#91cc75',
        },
        barWidth: '95%',
      };
    } else {
      // Regular line trace
      return {
        name: trace.name,
        type: 'line' as const,
        data: (trace.x || []).map((xVal, idx) => [xVal, (trace.y || [])[idx]]),
        lineStyle: {
          color: trace.marker?.color,
        },
        itemStyle: {
          color: trace.marker?.color,
        },
        smooth: false,
        symbol: trace.mode?.includes('markers') ? 'circle' : 'none',
        symbolSize: 6,
      };
    }
  });

  // Determine x-axis min/max
  const xAxisMin = xlim?.[0] !== null && xlim?.[0] !== undefined ? xlim[0] : 'dataMin';
  const xAxisMax = xlim?.[1] !== null && xlim?.[1] !== undefined ? xlim[1] : 'dataMax';
  
  // Determine y-axis min/max
  const yAxisMin = ylim?.[0] !== null && ylim?.[0] !== undefined ? ylim[0] : undefined;
  const yAxisMax = ylim?.[1] !== null && ylim?.[1] !== undefined ? ylim[1] : undefined;

  // Convert cursors to ECharts markLine format
  const markLines: any[] = [];
  
  if (cursors && cursors.length > 0) {
    cursors.forEach((cursor) => {
      if (cursor.type === 'vertical') {
        markLines.push({
          name: cursor.name,
          xAxis: cursor.position,
          lineStyle: {
            color: cursor.color || 'red',
            width: cursor.line_width || 2,
            type: convertLineStyleToECharts(cursor.line_style || 'solid'),
          },
          label: {
            show: false,
          },
        });
      } else if (cursor.type === 'horizontal') {
        markLines.push({
          name: cursor.name,
          yAxis: cursor.position,
          lineStyle: {
            color: cursor.color || 'red',
            width: cursor.line_width || 2,
            type: convertLineStyleToECharts(cursor.line_style || 'solid'),
          },
          label: {
            show: false,
          },
        });
      }
    });
  }

  // Add markLine to first series if we have cursors
  if (markLines.length > 0 && series.length > 0) {
    series[0].markLine = {
      symbol: 'none',
      data: markLines,
      animation: false,
    };
  }

  return {
    title: {
      text: title,
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
      },
    },
    legend: {
      data: traces.map((t) => t.name),
      bottom: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: xAxisTitle,
      nameLocation: 'middle',
      nameGap: 30,
      scale: true,
      min: xAxisMin,
      max: xAxisMax,
    },
    yAxis: {
      type: 'value',
      name: yAxisTitle,
      nameLocation: 'middle',
      nameGap: 50,
      scale: true,
      min: yAxisMin,
      max: yAxisMax,
    },
    series,
    animation: false,
    toolbox: {
      show: false,
    },
  };
}

export function detectAppendUpdate(
  prevTraces: TraceData[],
  newTraces: TraceData[]
): boolean {
  if (!prevTraces || prevTraces.length !== newTraces.length) {
    return false;
  }

  for (let i = 0; i < prevTraces.length; i++) {
    if (prevTraces[i].name !== newTraces[i].name) {
      return false;
    }
    
    // Histograms don't support append
    if (newTraces[i].type === 'histogram') {
      return false;
    }
    
    const prevLen = (prevTraces[i].x || []).length;
    const newLen = (newTraces[i].x || []).length;
    
    // Must have more data than before
    if (newLen <= prevLen) {
      return false;
    }
    
    // Check if old data is a prefix of new data (simple append)
    for (let j = 0; j < prevLen; j++) {
      if (prevTraces[i].x?.[j] !== newTraces[i].x?.[j] || 
          prevTraces[i].y?.[j] !== newTraces[i].y?.[j]) {
        return false;
      }
    }
  }

  return true;
}

export function getAppendData(
  prevTraces: TraceData[],
  newTraces: TraceData[]
): Array<{ seriesIndex: number; data: [number, number][] }> {
  const appendData: Array<{ seriesIndex: number; data: [number, number][] }> = [];

  for (let i = 0; i < newTraces.length; i++) {
    const prevLen = (prevTraces[i].x || []).length;
    const newX = (newTraces[i].x || []).slice(prevLen);
    const newY = (newTraces[i].y || []).slice(prevLen);

    if (newX.length > 0) {
      appendData.push({
        seriesIndex: i,
        data: newX.map((x, idx) => [x, newY[idx]]),
      });
    }
  }

  return appendData;
}
