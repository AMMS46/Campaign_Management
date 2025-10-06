import { useMemo, useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

type MetricsResponse = { campaign_data: Record<string, any> }
type SalesResponse = { sales_recommendations: Record<string, any> }

export default function Sales() {
  const { data: metrics } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => (await axios.get<MetricsResponse>('/api/agents/metrics')).data,
  })

  const campaigns = ['All Campaigns', ...Object.keys(metrics?.campaign_data ?? {})]
  const [selected, setSelected] = useState<string>(campaigns[0] ?? 'All Campaigns')
  const [autoRan, setAutoRan] = useState(false)

  const { data: sales, mutateAsync: runSales, isPending: runningSales } = useMutation({
    mutationFn: async (subset: string | null) => (await axios.post<SalesResponse>('/api/agents/sales', {
      campaign_subset: subset ? [subset] : undefined,
    })).data,
  })

  // Auto-run analysis for all campaigns once when page loads
  useEffect(() => {
    if (!autoRan && campaigns.length > 1) {
      setSelected('All Campaigns')
      runSales(null)
      setAutoRan(true)
    }
  }, [autoRan, campaigns.length])

  const salesRecs = sales?.sales_recommendations ?? {}
  const current = selected && selected !== 'All Campaigns' ? salesRecs[selected] : null
  const timing = current?.timing_analysis
  const products = current?.product_analysis?.top_products ?? []

  const hourly = useMemo(() => (timing?.hourly_pattern ?? []).map((d: any) => ({
    hour: d.Hour,
    revenue: d['Price ($)'],
    quantity: d.Quantity,
  })), [timing])

  const daily = useMemo(() => (timing?.daily_pattern ?? []).map((d: any) => ({
    day: d.DayOfWeek,
    revenue: d['Price ($)'],
    quantity: d.Quantity,
  })), [timing])

  // Overall portfolio sales totals from metrics
  const overall = useMemo(() => {
    const entries = Object.values(metrics?.campaign_data ?? {}) as any[]
    const sum = (picker: (m: any) => number) => entries.reduce((a, m) => a + (picker(m) || 0), 0)
    const totalRevenue = sum(m => m.sales_metrics?.total_revenue)
    const totalTx = sum(m => m.sales_metrics?.total_transactions)
    const totalUnits = sum(m => m.sales_metrics?.total_units)
    const avgAOV = totalTx > 0 ? totalRevenue / totalTx : 0
    return { totalRevenue, totalTx, totalUnits, avgAOV }
  }, [metrics])

  // Overall (from agent output when multiple campaigns are analyzed)
  const overallFromAgent = useMemo(() => {
    const values = Object.values(salesRecs || {}) as any[]
    // Aggregate hourly
    const hourTo = new Map<number, { revenue: number; quantity: number }>()
    const dayTo = new Map<string, { revenue: number; quantity: number }>()
    const productTo = new Map<string, { qty: number; revenue: number }>()
    for (const v of values) {
      for (const h of (v?.timing_analysis?.hourly_pattern ?? [])) {
        const hour = Number(h.Hour)
        const item = hourTo.get(hour) || { revenue: 0, quantity: 0 }
        item.revenue += Number(h['Price ($)'] || 0)
        item.quantity += Number(h.Quantity || 0)
        hourTo.set(hour, item)
      }
      for (const d of (v?.timing_analysis?.daily_pattern ?? [])) {
        const day = String(d.DayOfWeek)
        const item = dayTo.get(day) || { revenue: 0, quantity: 0 }
        item.revenue += Number(d['Price ($)'] || 0)
        item.quantity += Number(d.Quantity || 0)
        dayTo.set(day, item)
      }
      for (const p of (v?.product_analysis?.top_products ?? [])) {
        const id = String(p['Product ID'])
        const item = productTo.get(id) || { qty: 0, revenue: 0 }
        item.qty += Number(p['Total_Quantity'] || 0)
        item.revenue += Number(p['Total_Revenue'] || 0)
        productTo.set(id, item)
      }
    }
    const hourly = Array.from(hourTo.entries()).sort((a,b)=>a[0]-b[0]).map(([hour, v]) => ({ hour, revenue: v.revenue, quantity: v.quantity }))
    const daily = Array.from(dayTo.entries()).map(([day, v]) => ({ day, revenue: v.revenue, quantity: v.quantity }))
    const peakHour = hourly.reduce((best, cur) => cur.revenue > (best?.revenue||-1) ? cur : best, null as any) || null
    const bestDay = daily.reduce((best, cur) => cur.revenue > (best?.revenue||-1) ? cur : best, null as any) || null
    const topProducts = Array.from(productTo.entries())
      .sort((a,b)=>b[1].revenue - a[1].revenue)
      .slice(0,5)
      .map(([id, v]) => ({ id, qty: v.qty, revenue: v.revenue, avgPrice: v.qty>0 ? v.revenue / v.qty : 0 }))
    return { hourly, daily, peakHour: peakHour?.hour, bestDay: bestDay?.day, topProducts }
  }, [salesRecs])

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="hero-bg rounded-2xl">
        <div className="px-6 py-10 flex items-center justify-between">
          <div>
            <div className="text-2xl md:text-3xl font-bold text-gray-900">Sales Intelligence</div>
            <div className="text-gray-700">Timing patterns, top products, and sales insights</div>
          </div>
          <Link to="/recommendations" className="btn-pill-secondary">Back to AI Analysis</Link>
        </div>
      </div>

      {/* Controls */}
      <div className="card flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <div className="font-semibold">Select Campaign</div>
            <div className="text-sm text-gray-600">Run sales analysis per campaign</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select className="px-4 py-2 rounded-lg border border-gray-200" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {campaigns.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {/* Analysis auto-runs; button removed */}
        </div>
      </div>

      {/* Overall Sales KPIs */}
      <div className="grid md:grid-cols-4 gap-4">
        <div className="kpi"><div className="label">Overall Revenue</div><div className="value text-3xl">${overall.totalRevenue.toLocaleString?.() ?? overall.totalRevenue}</div></div>
        <div className="kpi"><div className="label">Transactions</div><div className="value text-3xl">{overall.totalTx.toLocaleString?.() ?? overall.totalTx}</div></div>
        <div className="kpi"><div className="label">Units Sold</div><div className="value text-3xl">{overall.totalUnits.toLocaleString?.() ?? overall.totalUnits}</div></div>
        <div className="kpi"><div className="label">Avg AOV</div><div className="value text-3xl">${(overall.avgAOV || 0).toFixed(0)}</div></div>
      </div>

      {/* Timing charts + insights (single or aggregate) */}
      {(current || overallFromAgent.hourly.length > 0) && (
        <div className="grid gap-6">
          <div className="card border-l-4 border-green-500 ai-glow">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-lg font-semibold">AI Sales Insights</div>
                <div className="text-xs text-gray-600">Actionable recommendations based on product and timing analysis</div>
              </div>
            </div>
            <div className="grid gap-3">
              {(((current && current.recommendations) ? current.recommendations : (Object.values(salesRecs || {}) as any[]).flatMap(v => v?.recommendations ?? [])) as string[]).map((line: string, idx: number) => {
                const m = line.match(/\*\*(.*?)\s*\((HIGH|MEDIUM|LOW)\):\*\*\s*(.*)/i)
                if (m) {
                  const [, type, priority, text] = m
                  const color = priority.toUpperCase() === 'HIGH' ? 'bg-red-100 text-red-700' : priority.toUpperCase() === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'
                  return (
                    <div key={idx} className="text-sm flex flex-col gap-1 p-3 rounded-lg bg-white/70">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${color}`}>{priority.toUpperCase()}</span>
                        <span className="font-medium">{type.replace(/\*/g, '')}</span>
                      </div>
                      <div className="pl-0.5 text-gray-800">{text.replace(/\*/g, '')}</div>
                    </div>
                  )
                }
                const clean = line.replace(/\*/g, '').replace(/^•\s*/, '')
                return <div key={idx} className="text-sm p-3 rounded-lg bg-white/70">{clean}</div>
              })}
            </div>
          </div>

          <div className="card">
            <div className="font-semibold mb-2">Hourly Revenue Pattern</div>
            <MiniBar data={(current ? hourly : overallFromAgent.hourly)} xKey="hour" yKey="revenue" xLabel="Hour" yLabel="Revenue ($)" />
            <div className="text-xs text-gray-600 mt-2">Peak hour: {current ? (timing?.peak_hour ?? '—') : (overallFromAgent.peakHour ?? '—')}</div>
          </div>
          <div className="card">
            <div className="font-semibold mb-2">Sales by Day of Week</div>
            <MiniBar data={(current ? daily : overallFromAgent.daily)} xKey="day" yKey="revenue" xLabel="Day" yLabel="Revenue ($)" />
            <div className="text-xs text-gray-600 mt-2">Best day: {current ? (timing?.best_day ?? '—') : (overallFromAgent.bestDay ?? '—')}</div>
          </div>

          <div className="card">
            <div className="font-semibold mb-2">Top Selling Products</div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-4">Product ID</th>
                    <th className="py-1 pr-4">Units</th>
                    <th className="py-1 pr-4">Avg Price</th>
                    <th className="py-1 pr-4">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {(current ? products.map((p:any)=>({ id: p['Product ID'], qty: p['Total_Quantity'], avgPrice: p['Avg_Price'], revenue: p['Total_Revenue'] })) : overallFromAgent.topProducts)
                    .map((p: any) => (
                      <tr key={p.id} className="border-t">
                        <td className="py-1 pr-4">{p.id}</td>
                        <td className="py-1 pr-4">{p.qty}</td>
                        <td className="py-1 pr-4">${(p.avgPrice || 0).toFixed?.(2) ?? p.avgPrice}</td>
                        <td className="py-1 pr-4">${(p.revenue || 0).toLocaleString?.() ?? p.revenue}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Simple horizontal-scrolling bar chart. We intentionally match bar colors
// used on the Performance page (indigo/emerald) for visual consistency.
function MiniBar({ data, xKey, yKey, xLabel, yLabel }: { data: any[]; xKey: string; yKey: string; xLabel: string; yLabel: string }) {
  const max = Math.max(1, ...data.map(d => Number(d[yKey]) || 0))
  const width = 800
  const height = 180
  const barCount = data.length || 1
  const barW = Math.max(2, Math.floor(width / barCount) - 2)
  // Match bar colors used on Performance page: indigo and emerald
  const palette = ['#4F46E5', '#10B981']
  return (
    <div>
      <div className="w-full overflow-x-auto">
        <svg width={width} height={height} className="block">
          {/* Axes */}
          <line x1={0} y1={height-20} x2={width} y2={height-20} stroke="#e5e7eb" />
          <line x1={24} y1={0} x2={24} y2={height-20} stroke="#e5e7eb" />
          {/* Y labels */}
          <text x={0} y={12} fontSize={10} fill="#6b7280">{max.toLocaleString()}</text>
          <text x={0} y={height-24} fontSize={10} fill="#6b7280">0</text>
          {data.map((d, i) => {
            const val = Number(d[yKey]) || 0
            const h = Math.max(1, Math.round((val / max) * (height - 40)))
            const x = 28 + i * (barW + 2)
            const y = height - 20 - h
            const fill = palette[i % palette.length]
            return (
              <g key={i}>
                <rect x={x} y={y} width={barW} height={h} fill={fill} rx={3}>
                  <title>{`${xLabel || xKey}: ${d[xKey]}\n${yLabel || yKey}: ${val}`}</title>
                </rect>
                {/* Sparsified x tick labels */}
                {i % Math.ceil(barCount / 12 || 1) === 0 && (
                  <text x={x + barW/2} y={height-6} fontSize={10} fill="#6b7280" textAnchor="middle">{d[xKey]}</text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="flex justify-between text-[11px] opacity-80 mt-1">
        <span>{xLabel}</span>
        <span>{yLabel}</span>
      </div>
    </div>
  )
}


