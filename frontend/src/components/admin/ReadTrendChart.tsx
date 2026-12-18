'use client';

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

export default function ReadTrendChart({ data }: { data: { date: string; views: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = echarts.init(el);
    const n = data.length;
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    chart.setOption({
      animation: !reduceMotion,
      grid: { left: 8, right: 8, top: 16, bottom: 24, containLabel: true },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#1A1F26',
        borderColor: '#2A323C',
        textStyle: { color: '#F2F5F8', fontSize: 12 },
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } },
        formatter: (params: any) => {
          const p = Array.isArray(params) ? params[0] : params;
          return `${p.axisValue}<br/>阅读量：<b>${Number(p.value).toLocaleString('en-US')}</b>`;
        },
      },
      xAxis: {
        type: 'category',
        data: data.map((d) => d.date.slice(5).replace('-', '/')),
        axisLine: { lineStyle: { color: '#2A323C' } },
        axisTick: { show: false },
        axisLabel: {
          color: '#6E7A88',
          fontSize: 11,
          interval: (index: number) => {
            if (n <= 6) return true;
            const step = Math.ceil(n / 6);
            return index % step === 0 || index === n - 1;
          },
        },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#1E242C' } },
        axisLabel: { show: false },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: data.map((d, i) => {
            let color = '#2A323C';
            if (i === n - 1) color = '#FF5A36';
            else if (i >= n - 5) color = '#4CC9F0';
            else if (i >= n - 10) color = '#3A4652';
            return { value: d.views, itemStyle: { color, borderRadius: [3, 3, 0, 0] } };
          }),
        },
      ],
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [data]);

  const max = data.reduce((m, d) => Math.max(m, d.views), 0);
  return (
    <div
      ref={ref}
      role="img"
      aria-label={`近 30 天阅读趋势柱状图，共 ${data.length} 天数据，最高单日阅读量 ${max}`}
      className="h-[220px] w-full sm:h-[260px]"
    />
  );
}
