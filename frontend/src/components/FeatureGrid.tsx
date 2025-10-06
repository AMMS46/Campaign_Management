import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const features = [
  {
    title: 'Unified Analytics',
    desc: 'KPI overview, performance charts, and weekly trends for every campaign.',
    to: '/',
  },
  {
    title: 'AI Visual Insights',
    desc: 'Gemini-powered creative analysis with precise, actionable recommendations.',
    to: '/recommendations',
  },
  {
    title: 'Sales Intelligence',
    desc: 'Product, timing, and AOV signals that guide budget and strategy.',
    to: '/sales',
  },
  {
    title: 'Operational Automation',
    desc: 'Run multi-agent workflows and generate consolidated reports instantly.',
    to: '/performance',
  },
]

export default function FeatureGrid() {
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
      {features.map((f, i) => (
        <motion.div key={f.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card">
          <div className="font-semibold mb-1">{f.title}</div>
          <div className="text-sm opacity-80 mb-3">{f.desc}</div>
          <Link to={f.to} className="text-indigo-600 dark:text-indigo-400 text-sm">Explore →</Link>
        </motion.div>
      ))}
    </div>
  )
}





