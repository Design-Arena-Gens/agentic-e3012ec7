export type UserAsset = {
  id: string
  name: string
  type: string
  url: string
  file: File
  kind: 'image' | 'video'
}

export type TimelineSegment = {
  id: string
  startAt: number
  duration: number
  caption: string
  assetRef?: {
    assetId: string
    fit: 'cover'
    kenBurns?: boolean
  }
  style?: {
    captionPosition?: 'top' | 'bottom'
    captionTheme?: 'light' | 'dark'
  }
  transition?: 'none' | 'cross-fade' | 'slide-left'
}

export type TimelinePlan = {
  id: string
  topic: string
  width: number
  height: number
  fps: number
  totalDuration: number
  segments: TimelineSegment[]
}
