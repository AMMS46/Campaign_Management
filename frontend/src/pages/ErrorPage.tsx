import { Link, useRouteError } from 'react-router-dom'

export default function ErrorPage() {
  const error: any = useRouteError()
  return (
    <div className="min-h-[60vh] grid place-items-center">
      <div className="card text-center max-w-lg">
        <div className="text-3xl font-semibold mb-2">Something went wrong</div>
        <div className="text-sm opacity-80 mb-4">{error?.statusText || error?.message || 'Unexpected error'}</div>
        <div className="flex gap-3 justify-center">
          <Link to="/" className="card">Go to Overview</Link>
          <button onClick={() => location.reload()} className="card">Reload</button>
        </div>
      </div>
    </div>
  )
}








