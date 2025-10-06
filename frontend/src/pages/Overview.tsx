import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { motion } from 'framer-motion'
import { LineChart as LuLineChart, BarChart3, Rocket, Layers3 } from 'lucide-react'
import Hero from '../components/Hero'
import StatsStrip from '../components/StatsStrip'
import PartnersMarquee from '../components/PartnersMarquee'
import CtaBand from '../components/CtaBand'
 

type MetricsResponse = { campaign_data: Record<string, any> }

export default function Overview() {
  const { data, isLoading } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => (await axios.get<MetricsResponse>('/api/agents/metrics')).data,
  })

  const campaigns = Object.entries(data?.campaign_data ?? {})

  return (
    <div className="space-y-16">
      <Hero />
      
      <div className="bg-white/50 backdrop-blur-sm py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Trusted by leading brands</h2>
            <p className="text-gray-600">Join thousands of companies using RetailAI for campaign optimization</p>
          </div>
          <PartnersMarquee />
        </div>
      </div>

      {/* KPI strip removed for landing */}

      {/* Insight pills removed on landing */}

      {/* Feature grid removed on landing */}

      <motion.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="title mt-6 text-center">
        What This Platform Delivers
      </motion.h2>

      {isLoading && <div className="card">Loading...</div>}

      <div className="grid md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card card-fill-indigo">
          <div className="font-medium mb-3 text-lg">AI Visual Intelligence</div>
          <div className="text-gray-600">Analyze ad creatives with multimodal AI to surface issues and specific design changes that improve CTR.</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card card-fill-emerald">
          <div className="font-medium mb-3 text-lg">Sales-Driven Optimization</div>
          <div className="text-gray-600">Blend campaign metrics with real transaction data to prioritize products, timing, and budget allocation.</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card card-fill-fuchsia">
          <div className="font-medium mb-3 text-lg">Automated Reporting</div>
          <div className="text-gray-600">Run multi-agent workflows to produce consolidated insights and actions your team can implement.</div>
        </motion.div>
      </div>

      <CtaBand />
    </div>
  )
}


