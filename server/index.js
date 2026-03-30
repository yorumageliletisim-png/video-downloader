const express = require('express')
const cors = require('cors')
const { execFile, spawn } = require('child_process')
const path = require('path')
const fs = require('fs')
const os = require('os')

const app = express()
app.use(cors())
app.use(express.json())

const DIST = path.join(__dirname, '../dist')
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
}

const YT_DLP = process.env.YT_DLP_PATH || path.join(__dirname, 'yt-dlp')
const FFMPEG = (() => {
  try {
    const p = require('ffmpeg-static')
    fs.chmodSync(p, 0o755)
    console.log('ffmpeg yolu:', p)
    return p
  } catch (e) {
    console.log('ffmpeg-static yüklenemedi:', e.message)
    return null
  }
})()

function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    execFile(YT_DLP, args, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message))
      resolve(stdout)
    })
  })
}

function isYoutube(url) {
  return url.includes('youtube.com') || url.includes('youtu.be')
}

app.post('/api/info', async (req, res) => {
  const { url } = req.body
  if (!url) return res.status(400).json({ error: 'URL gerekli' })

  try {
    const extraArgs = isYoutube(url)
      ? ['--extractor-args', 'youtube:player_client=ios,android', '--no-check-certificates']
      : []
    const raw = await runYtDlp([
      '--dump-json',
      '--no-playlist',
      ...extraArgs,
      url,
    ])
    const info = JSON.parse(raw)

    const formats = (info.formats || [])
      .filter(f => f.vcodec !== 'none' && f.acodec !== 'none')
      .filter(f => f.ext !== 'mhtml')
      .map(f => ({
        format_id: f.format_id,
        ext: f.ext,
        resolution: f.resolution || (f.vcodec === 'none' ? 'audio only' : '?'),
        filesize: f.filesize || f.filesize_approx || null,
        vcodec: f.vcodec,
        acodec: f.acodec,
        tbr: f.tbr || null,
      }))
      .reverse()

    res.json({
      title: info.title,
      thumbnail: info.thumbnail,
      duration: info.duration || 0,
      uploader: info.uploader || info.channel || info.creator || '',
      platform: info.extractor_key || info.ie_key || 'Web',
      formats,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message || 'Video bilgisi alınamadı' })
  }
})

app.post('/api/download', async (req, res) => {
  const { url, formatId, audioOnly } = req.body
  if (!url) return res.status(400).json({ error: 'URL gerekli' })

  try {
    if (!audioOnly) {
      const ytArgs = isYoutube(url)
        ? ['--extractor-args', 'youtube:player_client=ios,android', '--no-check-certificates']
        : []
      const directUrl = await runYtDlp([
        '--get-url', '-f', formatId || 'best',
        '--no-playlist', ...ytArgs, url,
      ])
      const cleanUrl = directUrl.trim().split('\n')[0]
      if (cleanUrl && cleanUrl.startsWith('http')) {
        return res.json({ directUrl: cleanUrl })
      }
    }
  } catch {}

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vdl-'))
  const outTemplate = path.join(tmpDir, '%(title)s.%(ext)s')

  try {
    const ffmpegArgs = FFMPEG ? ['--ffmpeg-location', FFMPEG] : []
    const ytArgs = isYoutube(url)
      ? ['--extractor-args', 'youtube:player_client=ios,android', '--no-check-certificates']
      : []
    const args = audioOnly
      ? ['-f', 'bestaudio', '-x', '--audio-format', 'mp3', ...ffmpegArgs, ...ytArgs, '-o', outTemplate, '--no-playlist', url]
      : ['-f', formatId || 'best', ...ffmpegArgs, ...ytArgs, '-o', outTemplate, '--no-playlist', url]

    await new Promise((resolve, reject) => {
      const proc = spawn(YT_DLP, args)
      proc.stderr.on('data', d => process.stderr.write(d))
      proc.on('close', code => code === 0 ? resolve() : reject(new Error('yt-dlp başarısız')))
    })

    const files = fs.readdirSync(tmpDir)
    if (!files.length) throw new Error('Dosya bulunamadı')

    const filePath = path.join(tmpDir, files[0])
    const filename = files[0]

    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`)
    res.setHeader('Content-Type', 'application/octet-stream')

    const stream = fs.createReadStream(filePath)
    stream.pipe(res)
    stream.on('end', () => {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    })
  } catch (err) {
    fs.rmSync(tmpDir, { recursive: true, force: true })
    console.error(err)
    res.status(500).json({ error: err.message || 'İndirme başarısız' })
  }
})

if (fs.existsSync(DIST)) {
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor`))
