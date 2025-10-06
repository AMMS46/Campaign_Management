import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Brain, Image as LuImage, BadgeDollarSign, ArrowLeft, Check, X, Copy, Wand2, Download, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { postActivity } from '../lib/api'

type MetricsResponse = { campaign_data: Record<string, any> }
type VisualsResponse = { recommendations: Record<string, string> }
type SalesResponse = { sales_recommendations: Record<string, any> }

export default function Recommendations() {
  const { data: metrics } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => (await axios.get<MetricsResponse>('/api/agents/metrics')).data,
  })

  const [context, setContext] = useState<string>('All Campaigns')
  const campaigns = ['All Campaigns', ...Object.keys(metrics?.campaign_data ?? {})]

  const { data: visuals, mutateAsync: runVisuals, isPending: runningVisuals } = useMutation({
    mutationFn: async (subset: string | null) => (await axios.post<VisualsResponse>('/api/agents/visuals', {
      campaign_subset: subset ? [subset] : undefined,
    })).data,
  })

  // Sales intelligence moved to Sales page

  const recs = visuals?.recommendations ?? {}
  const salesRecs = {}

  const qc = useQueryClient()

  const [pending, setPending] = useState<string>('')
  const [refreshByCampaign, setRefreshByCampaign] = useState<Record<string, number>>({})
  const [generatedUrlByCampaign, setGeneratedUrlByCampaign] = useState<Record<string, string>>({})
  const [genMessageByCampaign, setGenMessageByCampaign] = useState<Record<string, string>>({})
  const [lastAction, setLastAction] = useState<Record<string, 'approved' | 'rejected' | ''>>({})

  // Record approvals in the activity feed so they surface on the Performance page
  async function handleApprove(campaign: string) {
    try {
      setPending(campaign)
      await postActivity({ title: 'Recommendation approved', detail: campaign, event_type: 'approval' })
      setLastAction(prev => ({ ...prev, [campaign]: 'approved' }))
      qc.invalidateQueries({ queryKey: ['activity'] })
    } finally {
      setPending('')
    }
  }

  // Rejections are also recorded, but we hide them in the Recent Activity feed
  async function handleReject(campaign: string) {
    try {
      setPending(campaign)
      await postActivity({ title: 'Recommendation rejected', detail: campaign, event_type: 'rejection' })
      setLastAction(prev => ({ ...prev, [campaign]: 'rejected' }))
      qc.invalidateQueries({ queryKey: ['activity'] })
    } finally {
      setPending('')
    }
  }

  const renderVisualContent = (text: string) => {
    const clean = text.replace(/\r/g, '')
    const lines = clean.split('\n').map(l => l.trim()).filter(Boolean)

    const blocks: { title?: string; items: string[] }[] = []
    let current: { title?: string; items: string[] } | null = null

    const startBlock = (title?: string) => {
      if (current) blocks.push(current)
      current = { title, items: [] }
    }

    for (const line of lines) {
      const heading = line.match(/^\*\*(.+?):\*\*$/)
      const numbered = line.match(/^\d+\.[)\-]?(.*)$/)
      const bulleted = line.match(/^\*\s*(.*)$/)

      if (heading) {
        startBlock(heading[1].trim())
      } else if (numbered) {
        if (!current) startBlock()
        current!.items.push(numbered[1].trim().replace(/\*\*/g, ''))
      } else if (bulleted) {
        if (!current) startBlock()
        current!.items.push(bulleted[1].trim().replace(/\*\*/g, ''))
      } else {
        // plain sentence, attach to last item or create new
        if (!current) startBlock()
        if (current!.items.length === 0) current!.items.push(line.replace(/\*\*/g, ''))
        else current!.items[current!.items.length - 1] += ' ' + line.replace(/\*\*/g, '')
      }
    }
    if (current) blocks.push(current)

    return (
      <div className="space-y-4">
        {blocks.map((b, i) => (
          <div key={i}>
            {b.title && <div className="font-semibold mb-1">{b.title}</div>}
            <ul className="list-disc pl-5 space-y-1">
              {b.items.map((it, idx) => (
                <li key={idx} className="text-sm">{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }

  function copyText(text: string) {
    try { navigator.clipboard.writeText(text) } catch {}
  }

  async function generateUpdatedCreative(campaign: string, text: string, aggressive = false) {
    setGenMessageByCampaign(prev => ({ ...prev, [campaign]: 'Preparing source…' }))
    // Auto-use the current saved creative; send JSON body
    const q = new URLSearchParams({ campaign })
    const imgRes = await fetch('/api/agents/visuals/current-image?' + q.toString())
    const imgData = await imgRes.json()
    if (!imgData?.image_b64) {
      console.error('No source image_b64 for', campaign, imgData)
      setGenMessageByCampaign(prev => ({ ...prev, [campaign]: 'Could not load current creative (no image found).' }))
      return
    }
    console.log('Loaded source image for', campaign, 'b64 length', imgData.image_b64?.length)
    const res = await fetch('/api/agents/visuals/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaign_name: campaign,
        suggestions_text: text,
        strength: aggressive ? 0.9 : 0.6,
        source_image_b64: imgData.image_b64,
        aggressive,
      })
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.error('Generate failed', res.status, errText)
      try {
        const err = JSON.parse(errText)
        setGenMessageByCampaign(prev => ({ ...prev, [campaign]: err?.message || `Generate failed (${res.status})` }))
      } catch {
        setGenMessageByCampaign(prev => ({ ...prev, [campaign]: `Generate failed (${res.status})` }))
      }
      return
    }
    const data = await res.json()
    console.log('Generate payload debug', { campaign, used_prompt: data?.used_prompt, has_b64: !!data?.image_b64 })
    if (data?.image_url || data?.image_b64) {
      // Show generated image immediately and also refresh base64 fallback
      const showUrl = data.image_b64 || (data.image_url + `?t=${Date.now()}`)
      setGeneratedUrlByCampaign(prev => ({ ...prev, [campaign]: showUrl }))
      setRefreshByCampaign(prev => ({ ...prev, [campaign]: (prev[campaign] || 0) + 1 }))
      setGenMessageByCampaign(prev => ({ ...prev, [campaign]: data.generated === false ? 'Returned original (model did not produce a new image).' : 'Generated!' }))
      console.log('Generated image for', campaign, { image_url: data.image_url, has_b64: !!data.image_b64 })
      try {
        await postActivity({ title: data.generated === false ? 'Creative returned original' : 'Creative generated', detail: `${campaign}${aggressive ? ' (Aggressive)' : ''}`, event_type: 'visual' })
        qc.invalidateQueries({ queryKey: ['activity'] })
      } catch {}
    } else {
      setGenMessageByCampaign(prev => ({ ...prev, [campaign]: 'No image returned from generator.' }))
      console.warn('Generate returned no image payload', data)
    }
  }

  return (
    <div className="grid gap-8">
      {/* Demo Navigation */}
      <div className="flex items-center justify-between">
        <Link to="/demo" className="flex items-center gap-2 text-sm opacity-70 hover:opacity-100">
          <ArrowLeft size={16} />
          Back to Demo
        </Link>
        <div className="flex gap-2">
          <Link to="/performance" className="px-3 py-1 text-sm rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
            Performance
          </Link>
          <Link to="/sales" className="px-3 py-1 text-sm rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
            Sales
          </Link>
        </div>
      </div>

      {/* Hero Section - warm gradient */}
      <div className="hero-bg rounded-2xl z-0">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-10"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            AI-Powered Campaign Intelligence
          </h1>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto">
            Unlock the full potential of your campaigns with advanced AI analysis. Get visual insights, sales intelligence, and actionable recommendations.
          </p>
        </motion.div>
      </div>

      {/* Analysis Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card bg-gradient-to-r from-teal-50 to-emerald-50 border-emerald-200 sticky top-12 z-50 ai-glow -mt-6"
      >
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center">
              <Brain className="text-white" size={18} />
            </div>
            <div>
              <div className="font-semibold">Select Campaign Context</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Choose which campaigns to analyze</div>
            </div>
          </div>
          <div className="flex gap-3">
            <select
              className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              value={context} 
              onChange={(e) => setContext(e.target.value)}
            >
              {campaigns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium disabled:opacity-50"
              onClick={async () => {
                const subset = context === 'All Campaigns' ? null : context
                try {
                  await postActivity({ title: 'Visual analysis started', detail: subset ? subset : 'All Campaigns', event_type: 'visual' })
                } catch {}
                await runVisuals(subset)
                try { qc.invalidateQueries({ queryKey: ['activity'] }) } catch {}
              }} 
              disabled={runningVisuals}
            >
              <span className="inline-flex items-center gap-2">
                <LuImage size={16} />
                {runningVisuals ? 'Analyzing…' : 'Visual Analysis'}
              </span>
            </motion.button>
            {/* Sales Intelligence moved to dedicated Sales page */}
          </div>
        </div>
      </motion.div>

      {runningVisuals && (
        <div className="card ai-glow mt-6 z-10">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 grid place-items-center text-white">🤖</div>
            <div className="text-sm">
              <div className="font-medium">AI is generating insights…</div>
              <div className="dot-typing"><span></span><span></span><span></span></div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {Object.entries(recs).length === 0 && Object.entries(salesRecs).length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-12"
        >
          <div className="h-24 w-24 mx-auto mb-6 rounded-full bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center">
            <span className="text-4xl">🤖</span>
          </div>
          <h3 className="text-xl font-semibold mb-2">Ready to Unlock AI Insights?</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
            Select a campaign context and run either visual analysis or sales intelligence to get started. Our AI agents will analyze your data and provide actionable recommendations.
          </p>
        </motion.div>
      )}

      {Object.entries(recs).length > 0 && (
        <div className="grid gap-6 mt-12 relative z-10">
          {/* Visual column */}
          <div className="card border-l-4 border-purple-500 ai-glow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">V</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Visual Analysis</h3>
                  <p className="text-xs text-gray-600">AI-powered creative insights</p>
                </div>
              </div>
            </div>
            <div className="grid gap-4">
              {Object.entries(recs).map(([k, v], idx) => (
                <motion.div key={k} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} className="p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-purple-800">{k}</h4>
                    <div className="flex items-center gap-2">
                      <button onClick={() => copyText(typeof v === 'string' ? v : String(v))} className="px-2 py-1 rounded-md text-xs bg-white text-slate-800 inline-flex items-center gap-1"><Copy size={14} /> Copy</button>
                      <button onClick={() => generateUpdatedCreative(k, typeof v === 'string' ? v : String(v))} className="px-4 py-2 rounded-lg text-sm bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-2"><Wand2 size={16} /> Generate Updated Creative</button>
                      <button onClick={() => generateUpdatedCreative(k, typeof v === 'string' ? v : String(v), true)} className="px-4 py-2 rounded-lg text-sm bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-2"><Wand2 size={16} /> Aggressive Changes</button>
                      {genMessageByCampaign[k] && <span className="text-xs text-gray-600">{genMessageByCampaign[k]}</span>}
                    </div>
                  </div>
                  {/* Current creative preview */}
                  <CurrentCreative campaign={k} refreshKey={refreshByCampaign[k] || 0} overrideUrl={generatedUrlByCampaign[k]} />
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1">{renderVisualContent(typeof v === 'string' ? v : String(v))}</div>
                    <div className="flex flex-col gap-2 min-w-[140px]">
                      <button onClick={() => handleApprove(k)} disabled={pending===k} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm inline-flex items-center gap-2 disabled:opacity-60"><Check size={16} /> {pending===k ? 'Saving…' : 'Approve'}</button>
                      <button onClick={() => handleReject(k)} disabled={pending===k} className="px-3 py-2 rounded-lg bg-rose-600 text-white text-sm inline-flex items-center gap-2 disabled:opacity-60"><X size={16} /> {pending===k ? 'Saving…' : 'Reject'}</button>
                      {lastAction[k] && (
                        <div className={`text-xs text-center ${lastAction[k]==='approved' ? 'text-emerald-700' : 'text-rose-700'}`}>{lastAction[k]==='approved' ? 'Approved' : 'Rejected'}</div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

        </div>
      )}

  {/* Sales Intelligence moved to /sales */}
    </div>
  )
}

function CurrentCreative({ campaign, refreshKey, overrideUrl }: { campaign: string, refreshKey: number, overrideUrl?: string }) {
  const [img, setImg] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)
  async function fetchImage() {
    try {
      setLoading(true)
      const q = new URLSearchParams({ campaign, t: String(Date.now()) })
      const res = await fetch('/api/agents/visuals/current-image?' + q.toString())
      const data = await res.json()
      if (data?.image_b64) setImg(data.image_b64)
    } catch (e) {
      // ignore
    } finally {
      setLoading(false)
    }
  }
  function downloadImage() {
    try {
      if (!img) return
      const link = document.createElement('a')
      link.href = img
      const ext = img.startsWith('data:image/') ? (img.split(';')[0].split('/')[1] || 'png') : 'png'
      link.download = `${campaign.replace(/\s+/g,'_').toLowerCase()}_${Date.now()}.${ext}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch {}
  }
  useEffect(() => {
    // Auto-fetch on mount and when campaign changes
    if (overrideUrl) {
      // Prefer showing generated URL if present
      setImg(overrideUrl)
    } else {
      fetchImage()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign, refreshKey, overrideUrl])

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs text-gray-600">Current Creative</div>
        <div className="flex items-center gap-2">
          <button onClick={fetchImage} disabled={loading} className="px-3 py-1.5 rounded-md text-xs bg-white text-slate-800 inline-flex items-center gap-1 border border-gray-200">
            <RefreshCw size={14} /> {loading ? 'Refreshing…' : 'Refresh Creative'}
          </button>
          <button onClick={downloadImage} disabled={!img || loading} className="px-3 py-1.5 rounded-md text-xs bg-white text-slate-800 inline-flex items-center gap-1 border border-gray-200 disabled:opacity-60">
            <Download size={14} /> Download
          </button>
        </div>
      </div>
      <div className="rounded-lg overflow-hidden border border-white/60 bg-white">
        {loading ? (
          <div className="p-4 text-sm opacity-70">Loading…</div>
        ) : (
          <img src={img} alt={campaign + ' current'} className="w-full h-96 object-contain bg-white" />
        )}
      </div>
    </div>
  )
}


