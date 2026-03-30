import { useState } from 'react'
import axios from 'axios'
import {
  Download,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Youtube,
  Twitter,
  Instagram,
  Music2,
  Globe,
  ChevronDown,
  Play,
  Film,
  Sparkles,
} from 'lucide-react'

interface VideoFormat {
  format_id: string
  ext: string
  resolution: string
  filesize: number | null
  vcodec: string
  acodec: string
  tbr: number | null
}

interface VideoInfo {
  title: string
  thumbnail: string
  duration: number
  uploader: string
  platform: string
  formats: VideoFormat[]
}

const PLATFORMS = [
  { name: 'YouTube', icon: Youtube },
  { name: 'Twitter / X', icon: Twitter },
  { name: 'Instagram', icon: Instagram },
  { name: 'TikTok', icon: Music2 },
  { name: 'Facebook', icon: Globe },
  { name: 'Reddit', icon: Globe },
  { name: 'Vimeo', icon: Play },
  { name: '1000+ Site', icon: Sparkles },
]

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatFilesize(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes > 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / 1024).toFixed(0)} KB`
}

function detectPlatform(url: string): string {
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube'
  if (url.includes('twitter.com') || url.includes('x.com')) return 'Twitter/X'
  if (url.includes('instagram.com')) return 'Instagram'
  if (url.includes('tiktok.com')) return 'TikTok'
  if (url.includes('facebook.com') || url.includes('fb.watch')) return 'Facebook'
  if (url.includes('reddit.com')) return 'Reddit'
  if (url.includes('vimeo.com')) return 'Vimeo'
  return 'Web'
}

export default function App() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState<string | null>(null)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [showAllFormats, setShowAllFormats] = useState(false)

  const handleFetch = async () => {
    if (!url.trim()) return
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      setError('YouTube desteği yakında eklenecek. Şimdilik Instagram, TikTok, Twitter, Vimeo ve daha fazlasını kullanabilirsiniz.')
      return
    }
    setLoading(true)
    setError('')
    setVideoInfo(null)
    setDownloaded(null)
    try {
      const res = await axios.post('/api/info', { url: url.trim() })
      setVideoInfo(res.data)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || 'Video bilgisi alınamadı. URL geçerli mi?')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (formatId: string) => {
    if (!videoInfo) return
    setDownloading(formatId)
    setDownloaded(null)
    try {
      const res = await axios.post('/api/download', { url: url.trim(), formatId })
      if (res.data.directUrl) {
        const a = document.createElement('a')
        a.href = res.data.directUrl
        a.download = `${videoInfo.title}.mp4`
        a.target = '_blank'
        a.click()
        setDownloaded(formatId)
        return
      }
      const res2 = await axios.post('/api/download', { url: url.trim(), formatId }, { responseType: 'blob' })
      const cd = res2.headers['content-disposition']
      const filename = cd ? cd.split('filename=')[1]?.replace(/"/g, '') || 'video.mp4' : 'video.mp4'
      const blobUrl = window.URL.createObjectURL(new Blob([res2.data]))
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = filename
      a.click()
      window.URL.revokeObjectURL(blobUrl)
      setDownloaded(formatId)
    } catch {
      setError('İndirme başarısız. Lütfen tekrar deneyin.')
    } finally {
      setDownloading(null)
    }
  }

  const handleDownloadAudio = async () => {
    if (!videoInfo) return
    setDownloading('audio')
    setDownloaded(null)
    try {
      const res = await axios.post('/api/download', { url: url.trim(), formatId: 'bestaudio', audioOnly: true }, { responseType: 'blob' })
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `${videoInfo.title}.mp3`
      a.click()
      window.URL.revokeObjectURL(blobUrl)
      setDownloaded('audio')
    } catch {
      setError('Ses indirme başarısız.')
    } finally {
      setDownloading(null)
    }
  }

  const visibleFormats = videoInfo
    ? showAllFormats ? videoInfo.formats : videoInfo.formats.slice(0, 5)
    : []

  const platform = url ? detectPlatform(url) : ''

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f0f1a 0%, #13111f 50%, #0a0a14 100%)',
      WebkitFontSmoothing: 'antialiased',
    }}>
      <div style={{ maxWidth: '680px', margin: '0 auto', padding: 'clamp(24px, 5vw, 56px) 16px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 'clamp(28px, 5vw, 48px)' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '7px',
            background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)',
            borderRadius: '99px', padding: '5px 14px', color: '#a78bfa',
            fontSize: 'clamp(11px, 3vw, 13px)', fontWeight: 500, marginBottom: '20px',
          }}>
            <Film size={12} />
            1000+ platform desteklenir
          </div>
          <h1 style={{
            fontSize: 'clamp(32px, 9vw, 52px)', fontWeight: 700, color: '#fff',
            marginBottom: '10px', letterSpacing: '-1px', lineHeight: 1.1,
          }}>
            Video{' '}
            <span style={{ background: 'linear-gradient(90deg, #a78bfa, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              İndirici
            </span>
          </h1>
          <p style={{ color: '#94a3b8', fontSize: 'clamp(14px, 3.5vw, 17px)', lineHeight: 1.5 }}>
            YouTube, Instagram, TikTok, Twitter ve daha fazlasından video indir
          </p>
        </div>

        {/* Platform badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px', marginBottom: 'clamp(24px, 5vw, 40px)' }}>
          {PLATFORMS.map((p) => (
            <div key={p.name} style={{
              display: 'inline-flex', alignItems: 'center', gap: '5px',
              padding: '5px 11px', borderRadius: '99px',
              fontSize: 'clamp(10px, 2.5vw, 12px)', fontWeight: 500,
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1',
            }}>
              <p.icon size={10} />
              {p.name}
            </div>
          ))}
        </div>

        {/* Input box */}
        <div style={{
          background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '20px', padding: 'clamp(14px, 3vw, 24px)', marginBottom: '14px',
        }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 200px', position: 'relative', minWidth: 0 }}>
              <div style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }}>
                <Link2 size={16} />
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
                placeholder="Video URL'sini yapıştırın..."
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px',
                  paddingLeft: '40px', paddingRight: platform ? '90px' : '12px',
                  paddingTop: '13px', paddingBottom: '13px',
                  color: '#fff', fontSize: 'clamp(13px, 3vw, 15px)', outline: 'none',
                  boxSizing: 'border-box', transition: 'border-color 0.2s',
                }}
              />
              {platform && (
                <span style={{
                  position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                  fontSize: '10px', color: '#a78bfa', fontWeight: 600,
                  background: 'rgba(139,92,246,0.15)', padding: '2px 8px', borderRadius: '99px',
                  whiteSpace: 'nowrap',
                }}>
                  {platform}
                </span>
              )}
            </div>
            <button
              onClick={handleFetch}
              disabled={loading || !url.trim()}
              style={{
                flex: '0 0 auto',
                background: loading || !url.trim() ? 'rgba(109,40,217,0.35)' : '#7c3aed',
                color: '#fff', border: 'none', borderRadius: '12px',
                padding: '13px clamp(16px, 4vw, 24px)',
                fontWeight: 600, fontSize: 'clamp(13px, 3vw, 15px)',
                cursor: loading || !url.trim() ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '7px',
                whiteSpace: 'nowrap', transition: 'background 0.2s',
                width: '100%',
              }}
            >
              {loading
                ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />Analiz ediliyor...</>
                : <><Download size={16} />Videoyu Getir</>
              }
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '10px',
            background: error.includes('yakında') ? 'rgba(234,179,8,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${error.includes('yakında') ? 'rgba(234,179,8,0.3)' : 'rgba(239,68,68,0.3)'}`,
            color: error.includes('yakında') ? '#facc15' : '#f87171',
            borderRadius: '12px', padding: '12px 14px', marginBottom: '14px',
            fontSize: 'clamp(12px, 3vw, 14px)', lineHeight: 1.5,
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            {error}
          </div>
        )}

        {/* Video result */}
        {videoInfo && (
          <div style={{
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '20px', overflow: 'hidden',
          }}>
            {/* Thumbnail + meta */}
            <div style={{
              display: 'flex', gap: '14px', padding: 'clamp(14px, 3vw, 20px)',
              borderBottom: '1px solid rgba(255,255,255,0.08)', alignItems: 'flex-start',
            }}>
              <div style={{
                position: 'relative', flexShrink: 0,
                width: 'clamp(100px, 28vw, 144px)', height: 'clamp(67px, 18vw, 96px)',
                borderRadius: '10px', overflow: 'hidden', background: '#000',
              }}>
                <img src={videoInfo.thumbnail} alt={videoInfo.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                {videoInfo.duration > 0 && (
                  <span style={{
                    position: 'absolute', bottom: '4px', right: '4px',
                    background: 'rgba(0,0,0,0.85)', color: '#fff',
                    fontSize: '10px', padding: '2px 5px', borderRadius: '4px', fontFamily: 'monospace',
                  }}>
                    {formatDuration(videoInfo.duration)}
                  </span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  color: '#fff', fontWeight: 600, fontSize: 'clamp(13px, 3.5vw, 15px)',
                  lineHeight: 1.4, marginBottom: '5px',
                  display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>
                  {videoInfo.title}
                </p>
                <p style={{ color: '#64748b', fontSize: 'clamp(11px, 2.5vw, 13px)', marginBottom: '8px' }}>
                  {videoInfo.uploader}
                </p>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                  fontSize: '11px', fontWeight: 500, color: '#a78bfa',
                  background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)',
                  padding: '2px 8px', borderRadius: '99px',
                }}>
                  <Globe size={9} />
                  {videoInfo.platform}
                </span>
              </div>
            </div>

            <div style={{ padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 20px) 8px' }}>
              {/* MP3 button */}
              <button
                onClick={handleDownloadAudio}
                disabled={!!downloading}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  gap: '8px', background: 'linear-gradient(90deg, rgba(219,39,119,0.75), rgba(124,58,237,0.75))',
                  color: '#fff', border: 'none', borderRadius: '12px',
                  padding: 'clamp(10px, 2.5vw, 12px)',
                  fontSize: 'clamp(13px, 3vw, 14px)', fontWeight: 600,
                  cursor: downloading ? 'not-allowed' : 'pointer',
                  opacity: downloading ? 0.6 : 1, marginBottom: '18px',
                  transition: 'opacity 0.2s',
                }}
              >
                {downloading === 'audio' ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> :
                  downloaded === 'audio' ? <CheckCircle2 size={14} /> : <Music2 size={14} />}
                {downloaded === 'audio' ? 'İndirildi!' : 'Sadece Ses İndir (MP3)'}
              </button>

              <p style={{ color: '#475569', fontSize: '11px', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '10px' }}>
                Video Formatları
              </p>
            </div>

            {/* Format list */}
            <div style={{ padding: '0 clamp(14px, 3vw, 20px) clamp(14px, 3vw, 20px)', display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {visibleFormats.map((fmt) => (
                <div key={fmt.format_id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '12px', padding: 'clamp(10px, 2.5vw, 12px) clamp(12px, 3vw, 16px)',
                  gap: '8px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{
                      width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
                      background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Film size={12} color="#a78bfa" />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ color: '#e2e8f0', fontSize: 'clamp(12px, 3vw, 14px)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {fmt.resolution !== 'audio only' ? fmt.resolution : 'Ses'}
                        <span style={{ marginLeft: '6px', color: '#64748b', fontSize: '10px', textTransform: 'uppercase' }}>
                          .{fmt.ext}
                        </span>
                      </p>
                      <p style={{ color: '#475569', fontSize: '11px' }}>
                        {[fmt.tbr ? `${Math.round(fmt.tbr)} kbps` : '', formatFilesize(fmt.filesize)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownload(fmt.format_id)}
                    disabled={!!downloading}
                    style={{
                      flexShrink: 0, display: 'flex', alignItems: 'center', gap: '5px',
                      background: downloading === fmt.format_id ? 'rgba(109,40,217,0.4)' : '#7c3aed',
                      color: '#fff', border: 'none', borderRadius: '8px',
                      padding: 'clamp(7px, 2vw, 9px) clamp(10px, 3vw, 14px)',
                      fontSize: 'clamp(11px, 2.5vw, 13px)', fontWeight: 600,
                      cursor: downloading ? 'not-allowed' : 'pointer', transition: 'background 0.2s',
                    }}
                  >
                    {downloading === fmt.format_id ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> :
                      downloaded === fmt.format_id ? <CheckCircle2 size={12} /> : <Download size={12} />}
                    <span style={{ display: 'clamp' }}>
                      {downloaded === fmt.format_id ? 'İndirildi' : 'İndir'}
                    </span>
                  </button>
                </div>
              ))}

              {videoInfo.formats.length > 5 && (
                <button
                  onClick={() => setShowAllFormats(!showAllFormats)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    gap: '6px', color: '#64748b', background: 'none', border: 'none',
                    fontSize: 'clamp(12px, 3vw, 14px)', cursor: 'pointer', padding: '8px',
                    transition: 'color 0.2s',
                  }}
                >
                  <ChevronDown size={14} style={{ transform: showAllFormats ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                  {showAllFormats ? 'Daha az göster' : `${videoInfo.formats.length - 5} format daha göster`}
                </button>
              )}
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', color: '#1e293b', fontSize: '12px', marginTop: '36px' }}>
          Sadece telif hakkı olmayan veya izin verilen içerikleri indirin.
        </p>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: #475569; }
        input:focus { border-color: rgba(139,92,246,0.5) !important; }
        button:hover:not(:disabled) { filter: brightness(1.12); }
        * { -webkit-tap-highlight-color: transparent; }
      `}</style>
    </div>
  )
}
