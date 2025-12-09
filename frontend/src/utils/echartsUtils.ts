import type { EChartsOption } from 'echarts';

export interface TraceData {
  x: number[];
  y: number[];
  name: string;
  mode?: string;
  type?: string;
  marker?: { color?: string };
}

export function convertTracesToEChartsOption(
  traces: TraceData[],
  title?: string,
  xAxisTitle?: string,
  yAxisTitle?: string
): EChartsOption {
  const series = traces.map((trace) => ({
    name: trace.name,
    type: 'line' as const,
    data: trace.x.map((xVal, idx) => [xVal, trace.y[idx]]),
    lineStyle: {
      color: trace.marker?.color,
    },
    itemStyle: {
      color: trace.marker?.color,
    },
    smooth: false,
    symbol: trace.mode?.includes('markers') ? 'circle' : 'none',
    symbolSize: 6,
  }));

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
      min: 'dataMin',
      max: 'dataMax',
    },
    yAxis: {
      type: 'value',
      name: yAxisTitle,
      nameLocation: 'middle',
      nameGap: 50,
      scale: true,
    },
    series,
    animation: false,
    // Disable mousewheel zoom to prevent passive event listener warning
    // Users can still zoom via dataZoom component if needed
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
    
    const prevLen = prevTraces[i].x.length;
    const newLen = newTraces[i].x.length;
    
    // Must have more data than before
    if (newLen <= prevLen) {
      return false;
    }
    
    // Check if old data is prefix of new data (simple append)
    for (let j = 0; j < prevLen; j++) {
      if (prevTraces[i].x[j] !== newTraces[i].x[j] || 
          prevTraces[i].y[j] !== newTraces[i].y[j]) {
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
    const prevLen = prevTraces[i].x.length;
    const newX = newTraces[i].x.slice(prevLen);
    const newY = newTraces[i].y.slice(prevLen);

    if (newX.length > 0) {
      appendData.push({
        seriesIndex: i,
        data: newX.map((x, idx) => [x, newY[idx]]),
      });
    }
  }

  return appendData;
}
