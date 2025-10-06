import { Link, Outlet } from 'react-router-dom'
import { Brain } from 'lucide-react'
import SiteFooter from './components/SiteFooter'

export default function App() {
  return (
    <div className="app-bg min-h-screen text-slate-900">
      <nav className="sticky top-0 z-10 backdrop-blur bg-gradient-to-r from-teal-500/10 via-indigo-500/10 to-rose-500/10 border-b border-white/30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 grid place-items-center">
              <Brain className="text-white" size={18} />
            </div>
            <div className="font-semibold tracking-tight">RetailAI</div>
          </div>
          <div className="flex gap-2 text-sm">
            <Link className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5" to="/">Overview</Link>
            <Link className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5" to="/demo">Demo</Link>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
      <div className="max-w-7xl mx-auto px-6">
        <SiteFooter />
      </div>
    </div>
  )
}


