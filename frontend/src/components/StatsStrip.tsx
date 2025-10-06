import { motion } from 'framer-motion'

const stats = [
  { label: 'Campaigns Tracked', value: '3' },
  { label: 'Avg CTR (7d)', value: '5.2%' },
  { label: 'Avg ROI', value: '8.9' },
  { label: 'Recommendations Generated', value: '15+' },
]

export default function StatsStrip() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ delay: i * 0.05 }}
          className="card"
        >
          <div className="text-2xl font-semibold">{s.value}</div>
          <div className="text-xs opacity-70">{s.label}</div>
        </motion.div>
      ))}
    </div>
  )
}








