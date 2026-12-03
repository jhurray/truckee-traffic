import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type Hls from 'hls.js'
import type { Camera } from '../data/cameraModel'
import type { StreamRuntimeStatus } from '../types/stream'

type UseCameraStreamOptions = {
  camera: Camera
  isActive: boolean
  isMuted?: boolean
  onRuntimeStatusChange?: (cameraId: string, status: StreamRuntimeStatus) => void
}

export function useCameraStream({
  camera,
  isActive,
  isMuted = true,
  onRuntimeStatusChange,
}: UseCameraStreamOptions) {
  const [localStatus, setLocalStatus] = useState<StreamRuntimeStatus>(() =>
    isActive ? 'loading' : 'idle',
  )
  const [snapshotVersion, setSnapshotVersion] = useState(() => Date.now())
  const [retryCount, setRetryCount] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const feed = camera.feed
  const hlsPlaylistUrl = feed.kind === 'hls' ? feed.playlistUrl : null
  const snapshotRefreshSeconds = feed.kind === 'snapshot' ? feed.refreshSeconds : null

  const updateStatus = useCallback(
    (status: StreamRuntimeStatus) => {
      setLocalStatus(status)
      onRuntimeStatusChange?.(camera.id, status)
    },
    [camera.id, onRuntimeStatusChange],
  )

  const snapshotStreamUrl = useMemo(() => {
    if (feed.kind !== 'snapshot') {
      return ''
    }

    const separator = feed.imageUrl.includes('?') ? '&' : '?'
    return `${feed.imageUrl}${separator}v=${snapshotVersion}`
  }, [feed, snapshotVersion])

  const previewImageUrl = useMemo(() => {
    if (feed.kind === 'snapshot') {
      return feed.imageUrl
    }

    return feed.posterUrl
  }, [feed])

  const refreshSnapshot = useCallback(() => {
    if (feed.kind !== 'snapshot') {
      return
    }
    updateStatus('loading')
    setSnapshotVersion(Date.now())
  }, [feed.kind, updateStatus])

  const retry = useCallback(() => {
    if (feed.kind === 'snapshot') {
      refreshSnapshot()
      return
    }
    updateStatus('loading')
    setRetryCount((current) => current + 1)
  }, [feed.kind, refreshSnapshot, updateStatus])

  useEffect(() => {
    if (!isActive || feed.kind !== 'snapshot' || !snapshotRefreshSeconds) {
      return
    }

    setSnapshotVersion(Date.now())
    const interval = window.setInterval(() => {
      setSnapshotVersion(Date.now())
    }, snapshotRefreshSeconds * 1000)

    return () => {
      window.clearInterval(interval)
    }
  }, [feed.kind, isActive, snapshotRefreshSeconds])

  useEffect(() => {
    const video = videoRef.current

    if (!isActive) {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }

      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }

      updateStatus('idle')
      return
    }

    if (feed.kind === 'iframe' || feed.kind === 'snapshot') {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }

      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }

      updateStatus('loading')
      return
    }

    if (!video || !hlsPlaylistUrl) {
      updateStatus('error')
      return
    }

    const handleCanPlay = () => {
      updateStatus('ready')
      void video.play().catch(() => {
        updateStatus('error')
      })
    }

    const handleFatalError = () => {
      updateStatus('error')
    }

    updateStatus('loading')
    video.addEventListener('canplay', handleCanPlay, { once: true })

    let cancelled = false

    const startPlayback = async () => {
      const hlsModule = await import('hls.js')
      if (cancelled) {
        return
      }

      const HlsPlayer = hlsModule.default
      if (HlsPlayer.isSupported()) {
        const hls = new HlsPlayer({
          maxBufferLength: 20,
          maxMaxBufferLength: 40,
        })

        hlsRef.current = hls
        hls.loadSource(hlsPlaylistUrl)
        hls.attachMedia(video)
        hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            handleFatalError()
          }
        })
        return
      }

      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.addEventListener('error', handleFatalError, { once: true })
        video.src = hlsPlaylistUrl
        video.load()
        return
      }

      handleFatalError()
    }

    void startPlayback()

    return () => {
      cancelled = true
      video.removeEventListener('canplay', handleCanPlay)
      video.removeEventListener('error', handleFatalError)
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [feed.kind, hlsPlaylistUrl, isActive, retryCount, updateStatus])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted
    }
  }, [isMuted])

  const handleMediaReady = useCallback(() => {
    updateStatus('ready')
  }, [updateStatus])

  const handleMediaError = useCallback(() => {
    updateStatus('error')
  }, [updateStatus])

  return {
    videoRef,
    localStatus,
    previewImageUrl,
    snapshotStreamUrl,
    retryCount,
    canMute: feed.kind === 'hls',
    refreshSnapshot,
    retry,
    handleMediaReady,
    handleMediaError,
  }
}
