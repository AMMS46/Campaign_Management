import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Line, LineChart, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts'
import { motion } from 'framer-motion'
import { LineChart as LuLineChart, BarChart3, ArrowLeft, Bot, CheckCircle2, Clock } from 'lucide-react'
import { useQuery as useRQ } from '@tanstack/react-query'
import { listActivity } from '../lib/api'
import { Link } from 'react-router-dom'

type MetricsResponse = { campaign_data: Record<string, any> }

export default function Performance() {
  const { data } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => (await axios.get<MetricsResponse>('/api/agents/metrics')).data,
  })

  const [selected, setSelected] = useState<string>('')
  const campaignEntries = Object.entries(data?.campaign_data ?? {})

  const portfolio = useMemo(() => campaignEntries.map(([name, m]: any) => ({
    name: name.replace('Campaign ', ''), CTR: m.avg_ctr, ROI: m.avg_roi,
    revenue: m.sales_metrics?.total_revenue || 0,
    transactions: m.sales_metrics?.total_transactions || 0,
    aov: m.sales_metrics?.aov || 0,
    units: m.sales_metrics?.total_units || 0,
  })), [campaignEntries])

  const totals = useMemo(() => {
    const count = portfolio.length || 1
    const sum = (key: 'CTR'|'ROI') => portfolio.reduce((a, c) => a + (Number(c[key]) || 0), 0)
    return {
      campaigns: portfolio.length,
      avgCTR: sum('CTR') / count,
      avgROI: sum('ROI') / count,
      revenue: portfolio.reduce((a, c) => a + (c.revenue || 0), 0),
      transactions: portfolio.reduce((a, c) => a + (c.transactions || 0), 0),
      avgAOV: (() => {
        const totalRev = portfolio.reduce((a, c) => a + (c.revenue || 0), 0)
        const totalTx = portfolio.reduce((a, c) => a + (c.transactions || 0), 0)
        return totalTx > 0 ? totalRev / totalTx : 0
      })(),
      units: portfolio.reduce((a, c) => a + (c.units || 0), 0),
    }
  }, [portfolio])

  const donutData = useMemo(() => {
    const rows = portfolio.map(p => ({ name: p.name, value: p.revenue || 1 }))
    const allZero = rows.every(r => r.value === 0)
    return allZero ? portfolio.map(p => ({ name: p.name, value: 1 })) : rows
  }, [portfolio])

  const colors = ['#4F46E5', '#10B981', '#D946EF', '#22d3ee', '#F59E0B']

  const firstKey = campaignEntries[0]?.[0] ?? ''
  const current = data?.campaign_data?.[selected || firstKey]
  const weekly = useMemo(() => (current?.weekly_data ?? []).map((w: any) => ({
    week: w.week,
    CTR: w.ctr,
    ROI: w.roi,
  })), [current])

  // Build real-time performance alerts from campaign metrics
  const alerts = useMemo(() => {
    const items: { level: 'high' | 'medium' | 'info'; message: string }[] = []
    for (const [name, m] of campaignEntries as any) {
      const ctr = Number(m?.avg_ctr ?? 0)
      const roi = Number(m?.avg_roi ?? 0)
      if (ctr < 3.0) {
        items.push({ level: 'high', message: `${name}: CTR ${ctr.toFixed(2)}% is critically low — prioritize creative changes.` })
      } else if (ctr < 4.0) {
        items.push({ level: 'medium', message: `${name}: CTR ${ctr.toFixed(2)}% below target — test headline and imagery.` })
      }
      if (roi < 6.0) {
        items.push({ level: 'high', message: `${name}: ROI ${roi.toFixed(2)} underperforming — shift budget or refine targeting.` })
      } else if (roi < 8.0) {
        items.push({ level: 'medium', message: `${name}: ROI ${roi.toFixed(2)} slightly below optimal — consider optimizations.` })
      }
      if ((m?.sales_metrics?.total_transactions ?? 0) === 0) {
        items.push({ level: 'info', message: `${name}: No transactions recorded — verify tracking and attribution.` })
      }
    }
    return items
  }, [campaignEntries])

  const { data: activities = [] } = useRQ({
    queryKey: ['activity'],
    queryFn: listActivity,
    refetchInterval: 15000,
  })

  return (
    <div className="grid gap-6">
      {/* Warm gradient hero band */}
      <div className="hero-bg rounded-2xl">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="px-6 py-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Performance</h1>
              <div className="text-gray-700">Portfolio CTR/ROI and weekly trends</div>
            </div>
            <Link to="/demo" className="btn-pill-secondary">Back to Demo</Link>
          </div>
        </motion.div>
      </div>
      {/* Demo Navigation */}
      <div className="flex items-center justify-between">
        <Link to="/demo" className="flex items-center gap-2 text-sm opacity-70 hover:opacity-100">
          <ArrowLeft size={16} />
          Back to Demo
        </Link>
        <div className="flex gap-2">
          <Link to="/sales" className="px-3 py-1 text-sm rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
            Sales
          </Link>
          <Link to="/recommendations" className="px-3 py-1 text-sm rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
            AI Analysis
          </Link>
        </div>
      </div>

      {/* KPI row */}
      {portfolio.length > 0 && (
        <div className="grid md:grid-cols-6 gap-4">
          <div className="kpi"><div className="label">Campaigns</div><div className="value text-3xl">{totals.campaigns}</div></div>
          <div className="kpi"><div className="label">Avg CTR</div><div className="value text-3xl">{totals.avgCTR.toFixed(2)}%</div></div>
          <div className="kpi"><div className="label">Avg ROI</div><div className="value text-3xl">{totals.avgROI.toFixed(2)}</div></div>
          <div className="kpi"><div className="label">Revenue</div><div className="value text-3xl">${totals.revenue.toLocaleString()}</div></div>
          <div className="kpi"><div className="label">Avg AOV</div><div className="value text-3xl">${totals.avgAOV.toFixed(0)}</div></div>
          <div className="kpi"><div className="label">Units Sold</div><div className="value text-3xl">{totals.units.toLocaleString()}</div></div>
        </div>
      )}

      {portfolio.length === 0 && (
        <div className="card">
          <div className="font-medium mb-2">No campaign metrics found</div>
          <div className="text-sm opacity-80 mb-3">The API returned no data. Please ensure the backend can read CSVs from the project root and is running on port 8000.</div>
          <div className="text-xs opacity-70">Troubleshoot:</div>
          <ul className="list-disc text-sm pl-5 opacity-80">
            <li>Verify files exist at C:\react_retail: ad_campaign_metrics.csv, ad_campaign_metrics_B.csv, ad_campaign_metrics_C.csv, sales_camp_data.csv</li>
            <li>Restart backend: uvicorn app.main:app --reload --port 8000</li>
            <li>Open http://localhost:8000/api/agents/metrics and confirm JSON has campaign_data</li>
          </ul>
        </div>
      )}

      {/* Performance alerts */}
      {alerts.length > 0 && (
        <div className="card">
          <div className="font-medium mb-3">Performance Alerts</div>
          <div className="space-y-3">
            {alerts.map((a, i) => (
              <div key={i} className={`p-3 rounded-lg border text-sm ${a.level==='high' ? 'bg-amber-50 border-amber-200' : a.level==='medium' ? 'bg-yellow-50 border-yellow-200' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`mr-2 px-2 py-0.5 rounded-md text-xs font-semibold ${a.level==='high' ? 'bg-red-100 text-red-700' : a.level==='medium' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>
                  {a.level === 'high' ? 'HIGH' : a.level === 'medium' ? 'MEDIUM' : 'INFO'}
                </span>
                {a.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main row: left activity rail + right charts */}
      <div className="grid lg:grid-cols-4 gap-4">
        <div className="lg:col-span-1">
          <div className="card">
            <div className="font-medium mb-3">Recent Activity</div>
            {/* We exclude rejections to keep this feed focused on wins and key actions */}
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {(activities as any[]).filter(a => a.event_type !== 'rejection').map((a: any) => (
                <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/60">
                  <div className="h-7 w-7 rounded-md bg-slate-900/10 text-slate-800 grid place-items-center">
                    {a.event_type === 'approval' ? <CheckCircle2 size={16} /> : <Bot size={16} />}
                  </div>
                  <div className="text-sm">
                    <div className="font-medium">{a.title}</div>
                    <div className="opacity-70">{a.detail}</div>
                    <div className="opacity-60 text-xs flex items-center gap-1"><Clock size={12} /> {new Date(a.timestamp * 1000).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
              {(activities as any[]).filter(a => a.event_type !== 'rejection').length === 0 && (
                <div className="text-sm opacity-70">No recent activity yet.</div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 grid lg:grid-cols-3 gap-4">
        <div className="card accent-indigo">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="text-indigo-600" size={18} />
          <div className="font-medium section-title text-base md:text-lg !bg-none !text-inherit">CTR by Campaign</div>
        </div>
        <div className="w-full h-64 rounded-lg bg-gradient-to-b from-indigo-50 to-transparent dark:from-indigo-950/20 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={portfolio}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis yAxisId="left" label={{ value: 'CTR (%)', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Bar yAxisId="left" dataKey="CTR" fill="#4F46E5" name="CTR (%)" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        </div>

        <div className="card">
          <div className="font-medium mb-3">Revenue Mix</div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4}>
                  {donutData.map((_, i) => (<Cell key={i} fill={colors[i % colors.length]} />))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="font-medium mb-3">ROI Leaderboard</div>
          <div className="space-y-3">
            {portfolio
              .slice()
              .sort((a, b) => (b.ROI || 0) - (a.ROI || 0))
              .map((p, idx) => {
                const max = Math.max(...portfolio.map(x => x.ROI || 0), 1)
                const pct = Math.max(2, Math.min(100, ((p.ROI || 0) / max) * 100))
                return (
                  <div key={p.name} className="text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-medium">{p.name}</div>
                      <div className="opacity-70">{(p.ROI || 0).toFixed(2)}</div>
                    </div>
                    <div className="progress-row"><div className="progress-fill" style={{ width: `${pct}%`, backgroundColor: colors[idx % colors.length] }} /></div>
                  </div>
                )
              })}
          </div>
        </div>
      </div>
      </div>

      {/* Revenue & Transactions charts */}
      {portfolio.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="card">
            <div className="font-medium mb-3">Revenue by Campaign</div>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={portfolio}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(v) => `$${Number(v).toLocaleString()}` as any} />
                  <Tooltip formatter={(v: any) => [`$${Number(v).toLocaleString()}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#10B981" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <div className="font-medium mb-3">Transactions by Campaign</div>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={portfolio}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="transactions" fill="#4F46E5" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Weekly trends */}
      {current && (
        <div className="card accent-purple">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <LuLineChart className="text-indigo-600" size={18} />
              <div className="font-medium section-title text-base md:text-lg !bg-none !text-inherit">Weekly Trends</div>
            </div>
            <select className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              value={selected || firstKey}
              onChange={(e) => setSelected(e.target.value)}
            >
              {campaignEntries.map(([k]) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis yAxisId="left" label={{ value: 'CTR (%)', angle: -90, position: 'insideLeft' }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'ROI', angle: -90, position: 'insideRight' }} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="CTR" stroke="#3498db" strokeWidth={2} name="CTR (%)" />
                <Line yAxisId="right" type="monotone" dataKey="ROI" stroke="#e74c3c" strokeWidth={2} name="ROI" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Removed detailed tables and sales/product sections per request */}
    </div>
  )
}


