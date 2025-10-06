import { useMemo } from 'react'

export default function KpiStrip({ data }: { data: Record<string, any> | undefined }) {
  const campaigns = Object.values(data ?? {}) as any[]

  const aggregates = useMemo(() => {
    if (campaigns.length === 0) return null
    const sum = (fn: (c: any) => number) => campaigns.reduce((a, c) => a + (fn(c) || 0), 0)
    return {
      avgCTR: sum(c => c.avg_ctr) / campaigns.length,
      avgROI: sum(c => c.avg_roi) / campaigns.length,
      totalWeeks: campaigns.reduce((a, c) => a + (c.total_weeks || 0), 0),
      revenue: campaigns.reduce((a, c) => a + (c.sales_metrics?.total_revenue || 0), 0),
      transactions: campaigns.reduce((a, c) => a + (c.sales_metrics?.total_transactions || 0), 0),
      aov: (() => {
        const totalRev = campaigns.reduce((a, c) => a + (c.sales_metrics?.total_revenue || 0), 0)
        const totalTx = campaigns.reduce((a, c) => a + (c.sales_metrics?.total_transactions || 0), 0)
        return totalTx > 0 ? totalRev / totalTx : 0
      })(),
    }
  }, [data])

  if (!aggregates) return null

  const items = [
    { label: 'Avg CTR', value: `${aggregates.avgCTR.toFixed(2)}%` },
    { label: 'Avg ROI', value: aggregates.avgROI.toFixed(2) },
    { label: 'Transactions', value: aggregates.transactions.toLocaleString() },
    { label: 'Revenue', value: `$${aggregates.revenue.toLocaleString()}` },
    { label: 'AOV', value: `$${aggregates.aov.toFixed(0)}` },
  ]

  return (
    <div className="grid md:grid-cols-5 gap-3">
      {items.map((it) => (
        <div key={it.label} className="kpi">
          <div className="label">{it.label}</div>
          <div className="value text-2xl">{it.value}</div>
        </div>
      ))}
    </div>
  )
}







