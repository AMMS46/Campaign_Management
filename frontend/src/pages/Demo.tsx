import { Link } from 'react-router-dom'
import { BarChart3, Table2, Brain, Rocket, Sparkles, FileCheck2, Clock3, ShieldCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

type MetricsResponse = { campaign_data: Record<string, any> }

export default function Demo() {
  const { data } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => (await axios.get<MetricsResponse>('/api/agents/metrics')).data,
  })

  const campaignCount = Object.keys(data?.campaign_data ?? {}).length

  return (
    <div className="grid gap-6">
      {/* Brand gradient hero */}
      <div className="hero-bg rounded-2xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center px-6 py-12 md:py-16"
        >
          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-2">Interactive Demo</h1>
          <p className="text-gray-700 max-w-3xl mx-auto">Explore the core capabilities: live performance, detailed drilldowns, and AI recommendations.</p>
          <div className="mt-8 rounded-xl overflow-hidden shadow-xl ring-1 ring-black/5 bg-white/60 relative">
            <AnimatedSvgDashboard src="/images/mvp-dashboard.svg" />
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/performance" className="btn-pill inline-flex items-center gap-2"><BarChart3 size={16} /> View Dashboard</Link>
            <Link to="/recommendations" className="btn-pill-secondary inline-flex items-center gap-2"><Brain size={16} /> Try AI Analysis</Link>
          </div>
        </motion.div>
      </div>

      {/* Product tour cards */}


      {/* How it works */}
      <div className="card ai-glow">
        <div className="font-semibold text-lg mb-4 flex items-center gap-2"><Rocket size={18} /> How the demo works</div>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="p-3 rounded-lg bg-white/70">
            <div className="font-medium mb-1">1. Load real metrics</div>
            <div className="opacity-80">CSV data is parsed at runtime to compute CTR/ROI and weekly trends.</div>
          </div>
          <div className="p-3 rounded-lg bg-white/70">
            <div className="font-medium mb-1">2. Explore dashboards</div>
            <div className="opacity-80">Compare campaigns, track revenue mix, and see ROI leaderboard insights.</div>
          </div>
          <div className="p-3 rounded-lg bg-white/70">
            <div className="font-medium mb-1">3. Generate AI insights</div>
            <div className="opacity-80">Run visual and sales agents; approve or reject actions to log activity.</div>
          </div>
        </div>
      </div>

      {/* Benefits strip */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-2"><Sparkles size={16} className="text-indigo-600" /> Smart recommendations</div>
          <div className="text-sm opacity-80">Actionable, concise guidance tailored to each creative and campaign.</div>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2"><Clock3 size={16} className="text-emerald-600" /> Faster decisions</div>
          <div className="text-sm opacity-80">Cut analysis time with a focused dashboard and one-click workflow.</div>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2"><ShieldCheck size={16} className="text-fuchsia-600" /> Transparent data</div>
          <div className="text-sm opacity-80">Metrics, weekly breakdowns, and sales signals are clearly presented.</div>
        </div>
      </div>

      {/* CTA band */}
      <div className="hero-bg rounded-2xl">
        <div className="px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <div className="text-xl font-semibold text-gray-900">Ready to explore the MVP?</div>
            <div className="text-gray-700">Jump into the dashboard or run AI analysis on real data.</div>
          </div>
          <div className="flex gap-3">
            <Link to="/performance" className="btn-pill inline-flex items-center gap-2"><BarChart3 size={16} /> Open Dashboard</Link>
            <Link to="/recommendations" className="btn-pill-secondary inline-flex items-center gap-2"><Brain size={16} /> Run Analysis</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
function AnimatedSvgDashboard({ src }: { src: string }) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <div className="relative">
      <motion.img
        ref={imgRef}
        src={src}
        alt="RetailAI MVP Dashboard"
        className="w-full h-auto"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      {/* bar and donut reveal overlays (approximate positions) */}
      {mounted && (
        <>
          {/* Bars left-to-right sweep reveal */}
          <motion.div
            className="absolute bg-white"
            style={{ left: '6%', right: '52%', top: '58%', height: '26%', opacity: 0.95 }}
            initial={{ width: '48%' }}
            animate={{ width: '0%' }}
            transition={{ delay: 0.25, duration: 1.0, ease: 'easeInOut' }}
          />
          {/* Donut pop-in */}
          <motion.div
            className="absolute bg-white rounded-full"
            style={{ left: '52%', right: '28%', top: '58%', height: '26%', opacity: 0.92 }}
            initial={{ scale: 1, opacity: 0.92 }}
            animate={{ scale: 0, opacity: 0 }}
            transition={{ delay: 0.9, duration: 0.6, ease: 'easeInOut' }}
          />
          {/* KPI counters shimmer */}
          <motion.div
            className="absolute"
            style={{ left: '6%', right: '6%', top: '38%', height: '12%' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.05, duration: 0.4 }}
          />
        </>
      )}
      {/* subtle one-time shimmer */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ backgroundPositionX: '-200%' }}
        animate={{ backgroundPositionX: '200%' }}
        transition={{ duration: 1.1, ease: 'easeInOut' }}
        style={{
          backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)',
          backgroundSize: '200% 100%'
        }}
      />
    </div>
  )
}



