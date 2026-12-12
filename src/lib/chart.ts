import type { EChartsOption } from 'echarts'

/* 整套图表统一在玻璃上：轴线是墨色毛边，文字是灰阶，主色只有琥珀一种 */

export const C = {
  ink: '#16161F',
  ink700: '#40404F',
  ink500: '#71717F',
  ink400: '#9399A8',
  ink300: '#B9BFCC',
  hair: 'rgba(18,20,34,0.08)',
  hairSoft: 'rgba(18,20,34,0.05)',
  amber: '#D08430',
  amberSoft: '#F6E5CB',
  rose: '#C0555F',
  teal: '#2C8479',
}

/** 透明气泡提示，玻璃感靠这一处统一 */
export const tooltip: EChartsOption['tooltip'] = {
  backgroundColor: 'rgba(252,252,254,0.86)',
  borderColor: 'rgba(255,255,255,0.8)',
  borderWidth: 1,
  padding: [8, 11],
  extraCssText:
    'backdrop-filter: blur(18px) saturate(180%); -webkit-backdrop-filter: blur(18px) saturate(180%); border-radius: 10px; box-shadow: 0 12px 32px -12px rgba(18,20,34,0.3);',
  textStyle: { color: '#16161F', fontSize: 12 },
}

export const axisLabel = { color: C.ink400, fontSize: 11 }

export const categoryAxis = (data: string[], extra: Record<string, unknown> = {}) => ({
  type: 'category' as const,
  data,
  axisLine: { lineStyle: { color: C.hair } },
  axisTick: { show: false },
  axisLabel,
  ...extra,
})

export const valueAxis = (extra: Record<string, unknown> = {}) => ({
  type: 'value' as const,
  splitLine: { lineStyle: { color: C.hairSoft } },
  axisLabel,
  ...extra,
})

/** 竖向渐变的柱子，顶亮底透，看起来像压在玻璃上的湿墨 */
export const barGradient = (from: string, to: string) => ({
  type: 'linear' as const,
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: from },
    { offset: 1, color: to },
  ],
})
