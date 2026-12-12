import type { EChartsOption } from 'echarts'

export const C = {
  ink: '#18181B',
  ink700: '#3F3F46',
  ink500: '#71717A',
  ink400: '#A1A1AA',
  ink300: '#D4D4D8',
  hair: 'rgba(24,24,27,0.09)',
  hairSoft: 'rgba(24,24,27,0.05)',
  amber: '#B8621E',
  amberSoft: '#F5E8DA',
  rose: '#B54852',
  teal: '#2A7B70',
}

export const tooltip: EChartsOption['tooltip'] = {
  backgroundColor: '#FFFFFF',
  borderColor: 'rgba(24,24,27,0.12)',
  borderWidth: 1,
  padding: [8, 11],
  extraCssText: 'border-radius: 8px; box-shadow: 0 8px 24px -8px rgba(24,24,27,0.18);',
  textStyle: { color: '#18181B', fontSize: 12 },
}

export const axisLabel = { color: C.ink500, fontSize: 11 }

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
