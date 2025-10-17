import { TimelinePlan, TimelineSegment, UserAsset } from '../../types'

export async function planReel(input: { topic: string; assets: UserAsset[] }): Promise<TimelinePlan> {
  const { topic, assets } = input
  const safeTopic = topic.trim().slice(0, 140)

  const baseDuration = 12 // seconds baseline; we will adjust by assets
  const numSegments = Math.max(4, Math.min(7, assets.length || 5))
  const segmentDuration = Math.max(2, Math.min(4, Math.floor(baseDuration / numSegments) + 1))

  const captions = generateCaptions(safeTopic, numSegments)

  const segments: TimelineSegment[] = Array.from({ length: numSegments }).map((_, idx) => {
    const asset = assets[idx % Math.max(1, assets.length)]
    const startAt = idx * segmentDuration
    const duration = segmentDuration
    const caption = captions[idx] ?? captions[captions.length - 1]

    return {
      id: `seg-${idx + 1}`,
      startAt,
      duration,
      caption,
      assetRef: asset ? { assetId: asset.id, fit: 'cover', kenBurns: asset.kind === 'image' } : undefined,
      style: {
        captionPosition: idx % 2 === 0 ? 'bottom' : 'top',
        captionTheme: idx % 3 === 0 ? 'light' : 'dark'
      },
      transition: idx === 0 ? 'none' : (idx % 2 === 0 ? 'slide-left' : 'cross-fade')
    }
  })

  const totalDuration = segments.reduce((s, seg) => s + seg.duration, 0)

  return {
    id: crypto.randomUUID(),
    topic: safeTopic,
    width: 1080,
    height: 1920,
    fps: 30,
    totalDuration,
    segments
  }
}

function generateCaptions(topic: string, count: number): string[] {
  const base = topic.replace(/\.$/, '')
  const templates = [
    `Intro: ${base}`,
    `Hook: Why this matters`,
    `Step 1: Start simple`,
    `Step 2: Level up`,
    `Pro tip: Avoid common mistakes`,
    `Key takeaway`,
    `CTA: Follow for more`
  ]
  if (count <= templates.length) return templates.slice(0, count)
  const extra = Array.from({ length: count - templates.length }).map((_, i) => `More: ${base} (${i + 1})`)
  return [...templates, ...extra]
}
