import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Sparkles, LineChart, Bot, ShieldCheck, Zap, BarChart3 } from 'lucide-react'

export default function Hero() {
  return (
    <div className="hero-bg text-white relative">
      <div className="relative max-w-6xl mx-auto px-6 py-14 md:px-10 md:py-20 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <div className="flex items-center gap-2 mb-3 opacity-90">
            <Sparkles size={16} />
            <span className="text-xs tracking-wide text-gray-700">AI-READY ANALYTICS</span>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-5xl font-bold leading-tight text-gray-900"
          >
            Analytics that drive
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-orange-600">
              decisions
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mt-4 md:mt-6 text-gray-700 max-w-xl"
          >
            RetailAI helps teams turn campaign behavior insights into clear next steps, 
            without delays or data bottlenecks.
          </motion.p>
          <div className="mt-6 flex gap-3">
            <Link to="/demo" className="btn-pill">
              Get Started Free
              <LineChart size={16} />
            </Link>
            <Link to="/performance" className="btn-pill-secondary">
              Get Demo
              <Bot size={16} />
            </Link>
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          className="rounded-3xl bg-white/90 backdrop-blur-xl p-4 md:p-6 shadow-2xl ring-1 ring-black/5 md:self-center md:justify-self-center md:-mt-4"
        >
          <div className="rounded-2xl bg-white border border-gray-200 shadow-inner p-2">
            <div className="h-80 md:h-96 rounded-xl overflow-hidden bg-white grid place-items-center">
              <img src="/images/POV_image.png.png" alt="Campaign Overview & AI Insights" className="max-w-full max-h-full object-contain" />
            </div>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            Preview your campaign workspace with rich analytics, AI insights, and collaborative actions.
          </div>
        </motion.div>
      </div>
    </div>
  )
}


