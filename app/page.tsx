"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import { planReel } from '../components/agent/AgentPlanner'
import { ReelComposer } from '../components/composer/ReelComposer'
import { TimelinePlan, UserAsset } from '../types'
import { cx } from '../lib/utils'

export default function HomePage() {
  const [topic, setTopic] = useState('How to brew better coffee at home')
  const [assets, setAssets] = useState<UserAsset[]>([])
  const [isPlanning, setIsPlanning] = useState(false)
  const [plan, setPlan] = useState<TimelinePlan | null>(null)
  const [status, setStatus] = useState<string>('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  const onFiles = async (files: FileList | null) => {
    if (!files) return
    const list: UserAsset[] = []
    for (const file of Array.from(files)) {
      const url = URL.createObjectURL(file)
      const kind = file.type.startsWith('video') ? 'video' : 'image'
      list.push({ id: crypto.randomUUID(), kind, file, url, name: file.name, type: file.type })
    }
    setAssets((prev) => [...prev, ...list])
  }

  const removeAsset = (id: string) => setAssets((prev) => prev.filter(a => a.id !== id))

  const handlePlan = async () => {
    setIsPlanning(true)
    setStatus('Planning reel...')
    const p = await planReel({ topic, assets })
    setPlan(p)
    setIsPlanning(false)
    setStatus('')
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[420px_1fr]">
      <section className="card p-4 md:p-6">
        <h2 className="mb-3 text-xl font-semibold">Inputs</h2>
        <label className="mb-2 block text-sm text-white/80">Topic</label>
        <input className="input mb-4" value={topic} onChange={(e)=>setTopic(e.target.value)} placeholder="Your reel topic" />

        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-white/80">Assets</span>
          <div className="text-xs text-white/50">Images or short videos</div>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-3">
          {assets.map(a => (
            <div key={a.id} className="group relative aspect-[9/16] overflow-hidden rounded-lg border border-white/10">
              {a.kind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url} alt={a.name} className="h-full w-full object-cover" />
              ) : (
                <video src={a.url} className="h-full w-full object-cover" muted playsInline />
              )}
              <button onClick={()=>removeAsset(a.id)} className="absolute right-1 top-1 hidden rounded bg-black/60 px-2 py-1 text-xs group-hover:block">Remove</button>
            </div>
          ))}
          <button onClick={()=>fileInputRef.current?.click()} className="aspect-[9/16] rounded-lg border-2 border-dashed border-white/20 hover:border-white/40 text-white/60 hover:text-white/80 flex items-center justify-center">
            Upload
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e)=>onFiles(e.target.files)} />

        <div className="mt-4 flex gap-3">
          <button className={cx('btn btn-primary', isPlanning && 'opacity-60')} disabled={isPlanning} onClick={handlePlan}>Plan Reel</button>
        </div>
        {status && <div className="mt-3 text-sm text-white/70">{status}</div>}
      </section>

      <section className="card p-4 md:p-6">
        <h2 className="mb-3 text-xl font-semibold">Preview & Render</h2>
        {!plan ? (
          <div className="rounded-lg border border-white/10 p-6 text-white/60">Plan your reel to see a preview and export options.</div>
        ) : (
          <ReelComposer plan={plan} assets={assets} />
        )}
      </section>
    </div>
  )
}
