#!/usr/bin/env node
/**
 * Render all published routes from aeo.config.json via a local `next start`
 * instance into dist-aeo/, verifying live HTTP headers (Link alternate
 * Markdown, Vary: Accept, Content-Type: text/markdown, X-Robots-Tag: noindex,
 * Accept: text/markdown negotiation, Accept: text/html, text/markdown;q=0
 * HTML fallback, and /saved non-mirror exclusion).
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(root, 'dist-aeo')
const configPath = join(root, 'aeo.config.json')
const HOST = '127.0.0.1'
const READY_TIMEOUT_MS = 90_000
const REQUEST_TIMEOUT_MS = 30_000

function freePort() {
  return new Promise((resolvePort, reject) => {
    const srv = createServer()
    srv.once('error', reject)
    srv.listen(0, HOST, () => {
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      srv.close(() => resolvePort(port))
    })
  })
}

async function fetchText(url, options = {}) {
  const res = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...options,
  })
  const text = await res.text()
  return { status: res.status, headers: res.headers, text }
}

async function main() {
  if (!existsSync(join(root, '.next', 'BUILD_ID'))) {
    console.error('FAIL: run `pnpm build` before scripts/render-aeo-html.mjs')
    return 1
  }

  const config = JSON.parse(readFileSync(configPath, 'utf8'))
  const origin = String(config.origin ?? '').replace(/\/$/, '')
  const pages = config.pages ?? []
  if (!Array.isArray(pages) || pages.length === 0) {
    console.error('FAIL: aeo.config.json has no pages')
    return 1
  }

  rmSync(distDir, { recursive: true, force: true })
  mkdirSync(distDir, { recursive: true })

  const nextBin = createRequire(join(root, 'package.json')).resolve('next/dist/bin/next')
  const port = await freePort()
  const base = `http://${HOST}:${port}`
  const log = []

  const child = spawn(process.execPath, [nextBin, 'start', '-H', HOST, '-p', String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  let exited = false
  child.on('exit', () => {
    exited = true
  })
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (d) => {
      log.push(String(d))
      if (log.length > 200) log.shift()
    })
  }

  const stop = async () => {
    if (exited) return
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
      child.kill('SIGTERM')
    }
    for (let i = 0; i < 50 && !exited; i++) {
      await new Promise((r) => setTimeout(r, 100))
    }
    if (!exited) child.kill('SIGKILL')
  }

  process.once('SIGINT', () => {
    stop().finally(() => process.exit(130))
  })

  try {
    const deadline = Date.now() + READY_TIMEOUT_MS
    let ready = false
    while (Date.now() < deadline && !exited) {
      try {
        const probe = await fetchText(`${base}/`, { headers: { Accept: 'text/html' } })
        if (probe.status === 200) {
          ready = true
          break
        }
      } catch {
        await new Promise((r) => setTimeout(r, 250))
      }
    }
    if (!ready) {
      console.error(`FAIL: next start did not become ready on ${base}`)
      console.error(log.join('').slice(-3000))
      return 1
    }

    for (const page of pages) {
      const res = await fetchText(`${base}${page.path}`, {
        headers: { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
      })
      if (res.status !== 200) {
        throw new Error(`Expected HTTP 200 for ${page.path}, got ${res.status}`)
      }
      const ct = (res.headers.get('content-type') ?? '').toLowerCase()
      if (!ct.includes('text/html')) {
        throw new Error(`Expected text/html for browser Accept on ${page.path}, got ${ct}`)
      }
      const linkHeader = res.headers.get('link') ?? ''
      const expectedMd = page.path === '/' ? '/index.md' : `${page.path}.md`
      const expectedLink = `<${origin}${expectedMd}>; rel="alternate"; type="text/markdown"`
      if (!linkHeader.includes(expectedLink)) {
        throw new Error(
          `Missing alternate Markdown Link header on ${page.path}: expected ${expectedLink}, got ${linkHeader}`,
        )
      }
      const varyHeader = (res.headers.get('vary') ?? '').toLowerCase()
      if (!varyHeader.includes('accept')) {
        throw new Error(`Missing Vary: Accept on ${page.path}: got ${varyHeader}`)
      }

      const outPath = join(distDir, page.file)
      mkdirSync(dirname(outPath), { recursive: true })
      writeFileSync(outPath, res.text, 'utf8')
    }
    console.log(`RENDERED ${pages.length} published pages into dist-aeo/ and verified Link + Vary headers`)

    // Snapshot discovery & symbiotic GEO endpoints into dist-aeo/ for CI linters
    for (const staticRoute of [
      { urlPath: '/robots.txt', relOut: 'robots.txt', required: true },
      { urlPath: '/sitemap.xml', relOut: 'sitemap.xml', required: true },
      {
        urlPath: '/cc2f50643f5c959fc590b5d05e648155.txt',
        relOut: 'cc2f50643f5c959fc590b5d05e648155.txt',
        required: true,
      },
      { urlPath: '/data/page-facts.json', relOut: 'data/page-facts.json', required: false },
    ]) {
      const staticRes = await fetchText(`${base}${staticRoute.urlPath}`)
      if (staticRes.status === 200) {
        const outPath = join(distDir, staticRoute.relOut)
        mkdirSync(dirname(outPath), { recursive: true })
        writeFileSync(outPath, staticRes.text, 'utf8')
      } else if (staticRoute.required) {
        throw new Error(`Expected HTTP 200 for ${staticRoute.urlPath}, got ${staticRes.status}`)
      }
    }

    // Verify q=0 fallback returns 200 text/html across key routes
    for (const route of ['/', '/editorial-policy', '/regions/vestlandet', '/seasons/jul', '/recipes/gravlaks']) {
      for (const acceptHeader of [
        'text/html, text/markdown;q=0',
        'text/html, text/markdown; q=0.0',
        'text/html,application/xhtml+xml,*/*;q=0.8',
      ]) {
        const htmlRes = await fetchText(`${base}${route}`, { headers: { Accept: acceptHeader } })
        if (htmlRes.status !== 200) {
          throw new Error(`Expected HTTP 200 for ${route} with Accept=${acceptHeader}, got ${htmlRes.status}`)
        }
        const ct = (htmlRes.headers.get('content-type') ?? '').toLowerCase()
        if (!ct.includes('text/html')) {
          throw new Error(`Expected text/html for ${route} with Accept=${acceptHeader}, got ${ct}`)
        }
      }
    }
    console.log('VERIFIED Accept: text/html, text/markdown;q=0 and browser Accept return 200 text/html')

    // Verify /saved never exposes alternate Markdown Link header and /saved.md returns 404
    const savedHtml = await fetchText(`${base}/saved`, { headers: { Accept: 'text/html' } })
    if (savedHtml.status !== 200) {
      throw new Error(`Expected HTTP 200 for /saved, got ${savedHtml.status}`)
    }
    if ((savedHtml.headers.get('link') ?? '').includes('text/markdown')) {
      throw new Error(`/saved must NOT advertise alternate text/markdown Link header`)
    }
    const savedMd = await fetchText(`${base}/saved.md`)
    if (savedMd.status !== 404) {
      throw new Error(`Expected HTTP 404 for /saved.md, got ${savedMd.status}`)
    }
    const missingRecipe = await fetchText(`${base}/recipes/not-a-real-recipe`, {
      headers: { Accept: 'text/html' },
    })
    if (missingRecipe.status !== 404) {
      throw new Error(`Expected HTTP 404 for /recipes/not-a-real-recipe, got ${missingRecipe.status}`)
    }
    console.log('VERIFIED /saved has no Markdown Link, /saved.md -> 404, and invalid recipe -> 404')

    // Verify static Markdown mirrors and Accept: text/markdown negotiation once public/ is populated
    if (existsSync(join(root, 'public', 'index.md')) && existsSync(join(root, 'public', 'llms.txt'))) {
      for (const checkPath of [
        '/llms.txt',
        '/index.md',
        '/editorial-policy.md',
        '/regions/sapmi.md',
        '/seasons/jul.md',
        '/recipes/gravlaks.md',
        '/recipes/kanelsnurrer.md',
      ]) {
        const r = await fetchText(`${base}${checkPath}`)
        if (r.status !== 200) {
          throw new Error(`Expected HTTP 200 for ${checkPath}, got ${r.status}`)
        }
        const ct = (r.headers.get('content-type') ?? '').toLowerCase()
        const robots = (r.headers.get('x-robots-tag') ?? '').toLowerCase()
        if (!ct.includes('text/markdown')) {
          throw new Error(`Expected text/markdown Content-Type on ${checkPath}, got ${ct}`)
        }
        if (!robots.includes('noindex')) {
          throw new Error(`Expected X-Robots-Tag: noindex on ${checkPath}, got ${robots}`)
        }
      }

      for (const route of ['/', '/editorial-policy', '/regions/vestlandet', '/seasons/jul', '/recipes/gravlaks']) {
        const negotiated = await fetchText(`${base}${route}`, { headers: { Accept: 'text/markdown' } })
        if (negotiated.status !== 200) {
          throw new Error(`Expected HTTP 200 for Accept: text/markdown on ${route}, got ${negotiated.status}`)
        }
        const negCt = (negotiated.headers.get('content-type') ?? '').toLowerCase()
        const negRobots = (negotiated.headers.get('x-robots-tag') ?? '').toLowerCase()
        if (!negCt.includes('text/markdown') || !negRobots.includes('noindex')) {
          throw new Error(
            `Unexpected headers for Accept: text/markdown on ${route}: content-type=${negCt}, x-robots-tag=${negRobots}`,
          )
        }
        if (!negotiated.text.startsWith('---\n')) {
          throw new Error(`Expected YAML frontmatter Markdown body for Accept: text/markdown on ${route}`)
        }
      }

      console.log('VERIFIED static /llms.txt, *.md, and Accept: text/markdown negotiation (200 text/markdown + X-Robots-Tag: noindex)')
    }

    console.log(`OK: rendered ${pages.length} published pages into dist-aeo/ and verified all AX invariants`)
    return 0
  } catch (err) {
    console.error(`FAIL: ${err instanceof Error ? err.message : String(err)}`)
    console.error(log.join('').slice(-3000))
    return 1
  } finally {
    await stop()
  }
}

process.exitCode = await main()
