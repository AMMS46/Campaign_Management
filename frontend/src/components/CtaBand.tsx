import { Link } from 'react-router-dom'

export default function CtaBand() {
  return (
    <div className="rounded-2xl bg-gradient-to-r from-gray-900 to-gray-800 text-white p-12 text-center">
      <h2 className="text-4xl font-bold mb-4">RetailAI is for teams that move. Make your move.</h2>
      <p className="text-xl mb-8 text-gray-300">Get started with AI-powered campaign intelligence today.</p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link 
          to="/demo" 
          className="btn-pill"
        >
          Get Started Free
        </Link>
        <Link 
          to="/performance" 
          className="btn-pill-secondary"
        >
          Get Demo
        </Link>
      </div>
    </div>
  )
}


