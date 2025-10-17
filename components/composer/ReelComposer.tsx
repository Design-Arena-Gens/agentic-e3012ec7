"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import { TimelinePlan, UserAsset } from '../../types'
import { cx } from '../../lib/utils'

export function ReelComposer({ plan, assets }: { plan: TimelinePlan; assets: UserAsset[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [isRendering, setIsRendering] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)

  const assetMap = useMemo(() => new Map(assets.map(a => [a.id, a])), [assets])

  useEffect(() => {
    setDownloadUrl(null)
    setProgress(0)
  }, [plan])

  const render = async () => {
    if (isRendering) return
    const canvas = canvasRef.current
    if (!canvas) return

    setIsRendering(true)
    setDownloadUrl(null)

    const ctx = canvas.getContext('2d')!
    const fps = plan.fps
    const totalFrames = Math.floor(plan.totalDuration * fps)

    const stream = canvas.captureStream(fps)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus' })
    const chunks: BlobPart[] = []
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }

    const waitRecorderStop = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve()
    })

    recorder.start()

    let currentTime = 0

    for (let frame = 0; frame <= totalFrames; frame++) {
      currentTime = frame / fps
      drawFrame(ctx, plan, assetMap, currentTime)
      await nextFrame()
      if (frame % fps === 0) setProgress(Math.round((frame / totalFrames) * 100))
    }

    recorder.stop()
    await waitRecorderStop

    const blob = new Blob(chunks, { type: 'video/webm' })
    const url = URL.createObjectURL(blob)
    setDownloadUrl(url)
    setIsRendering(false)
    setProgress(100)
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <div className="rounded-lg border border-white/10 p-3">
          <div className="mb-2 text-sm text-white/70">Timeline</div>
          <ol className="space-y-2">
            {plan.segments.map((s, i) => (
              <li key={s.id} className="rounded-md border border-white/10 p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{i + 1}. {s.caption}</div>
                  <div className="text-white/60">{s.duration}s</div>
                </div>
                <div className="text-white/50">{s.transition}</div>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex items-center gap-3">
          <button className={cx('btn btn-primary', isRendering && 'opacity-60')} disabled={isRendering} onClick={render}>
            {isRendering ? 'Rendering…' : 'Render Reel'}
          </button>
          {downloadUrl && (
            <a download="reel.webm" href={downloadUrl} className="btn btn-outline">Download .webm</a>
          )}
        </div>
        <div className="text-sm text-white/70">Progress: {progress}%</div>
      </div>

      <div className="flex items-start justify-center">
        <canvas ref={canvasRef} width={plan.width} height={plan.height} className="h-[480px] w-[270px] rounded-xl border border-white/10 bg-black" />
      </div>
    </div>
  )
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

function drawFrame(ctx: CanvasRenderingContext2D, plan: TimelinePlan, assetMap: Map<string, UserAsset>, t: number) {
  const { width, height } = plan

  // background
  const g = ctx.createLinearGradient(0, 0, width, height)
  g.addColorStop(0, '#0f1020')
  g.addColorStop(1, '#1a1440')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)

  // figure out active segment
  let acc = 0
  let segIdx = 0
  for (let i = 0; i < plan.segments.length; i++) {
    const seg = plan.segments[i]
    if (t >= acc && t < acc + seg.duration) { segIdx = i; break }
    acc += seg.duration
  }
  const seg = plan.segments[segIdx]
  const localT = Math.max(0, Math.min(1, (t - (plan.segments.slice(0, segIdx).reduce((s, x) => s + x.duration, 0))) / seg.duration))

  // transition in
  const transition = seg.transition
  if (transition === 'slide-left') {
    const x = (1 - easeOutCubic(Math.min(localT, 0.2) / 0.2)) * width
    ctx.save()
    ctx.translate(-x, 0)
    renderSegment(ctx, seg, assetMap, width, height, localT)
    ctx.restore()
  } else if (transition === 'cross-fade') {
    ctx.save()
    ctx.globalAlpha = easeInOutQuad(Math.min(localT, 0.3) / 0.3)
    renderSegment(ctx, seg, assetMap, width, height, localT)
    ctx.restore()
  } else {
    renderSegment(ctx, seg, assetMap, width, height, localT)
  }
}

function renderSegment(
  ctx: CanvasRenderingContext2D,
  seg: TimelinePlan['segments'][number],
  assetMap: Map<string, UserAsset>,
  width: number,
  height: number,
  localT: number
) {
  // media
  if (seg.assetRef) {
    const asset = assetMap.get(seg.assetRef.assetId)
    if (asset) {
      if (asset.kind === 'image') {
        drawImageCoverKenBurns(ctx, asset.url, width, height, seg.assetRef.kenBurns ? localT : 0)
      } else {
        drawVideoCover(ctx, asset.url, width, height)
      }
    }
  }

  // caption
  const margin = 40
  const maxWidth = width - margin * 2
  const isLight = seg.style?.captionTheme === 'light'

  ctx.save()
  ctx.textAlign = 'center'
  ctx.font = 'bold 64px system-ui, -apple-system, Segoe UI, Roboto, Inter, sans-serif'
  ctx.fillStyle = isLight ? 'white' : 'white'
  ctx.shadowColor = isLight ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 16
  const x = width / 2
  const y = seg.style?.captionPosition === 'top' ? margin + 80 : height - margin - 40

  wrapText(ctx, seg.caption, x, y, maxWidth, 68)

  // badge
  ctx.font = '600 28px system-ui, -apple-system, Segoe UI, Roboto, Inter, sans-serif'
  ctx.shadowBlur = 8
  ctx.globalAlpha = 0.9
  const badge = 'Reel Agent'
  const badgeWidth = ctx.measureText(badge).width
  const bx = width - margin - badgeWidth / 2 - 16
  const by = margin + 40
  ctx.fillStyle = 'rgba(13, 148, 136, 0.9)'
  roundRect(ctx, bx - badgeWidth / 2 - 12, by - 28, badgeWidth + 24, 40, 10)
  ctx.fillStyle = 'white'
  ctx.fillText(badge, bx, by)
  ctx.restore()
}

const imageCache = new Map<string, HTMLImageElement>()
function drawImageCoverKenBurns(ctx: CanvasRenderingContext2D, src: string, width: number, height: number, t: number) {
  let img = imageCache.get(src)
  if (!img) {
    img = new Image()
    img.src = src
    imageCache.set(src, img)
  }
  const iw = img.naturalWidth || 1920
  const ih = img.naturalHeight || 1080
  const scale = Math.max(width / iw, height / ih)
  const startScale = scale * 1.05
  const endScale = scale * 1.2
  const s = lerp(startScale, endScale, easeInOutQuad(t))
  const w = iw * s
  const h = ih * s
  const x = (width - w) / 2
  const y = (height - h) / 2
  ctx.drawImage(img, x, y, w, h)
}

const videoEls = new Map<string, HTMLVideoElement>()
function drawVideoCover(ctx: CanvasRenderingContext2D, src: string, width: number, height: number) {
  let v = videoEls.get(src)
  if (!v) {
    v = document.createElement('video')
    v.src = src
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.play()
    videoEls.set(src, v)
  }
  const vw = v.videoWidth || 1080
  const vh = v.videoHeight || 1920
  const scale = Math.max(width / vw, height / vh)
  const w = vw * scale
  const h = vh * scale
  const x = (width - w) / 2
  const y = (height - h) / 2
  ctx.drawImage(v, x, y, w, h)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    const wWidth = ctx.measureText(test).width
    if (wWidth > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)

  const offset = lines.length > 1 ? -((lines.length - 1) * lineHeight) / 2 : 0
  lines.forEach((l, i) => ctx.fillText(l, x, y + offset + i * lineHeight))
}

function easeInOutQuad(x: number) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2 }
function easeOutCubic(x: number) { return 1 - Math.pow(1 - x, 3) }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t }

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
  ctx.fill()
}
