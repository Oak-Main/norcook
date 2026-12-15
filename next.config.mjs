import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const isDevelopment = process.env.NODE_ENV === 'development'
const canonicalOrigin = 'https://www.norcook.app'
const repoRoot = path.dirname(fileURLToPath(import.meta.url))
const aeoConfig = JSON.parse(readFileSync(path.join(repoRoot, 'aeo.config.json'), 'utf8'))

const AEO_MIRROR_ROUTES = (aeoConfig.pages ?? []).map((page) => ({
  source: page.path,
  md: page.path === '/' ? '/index.md' : `${page.path}.md`,
}))

/**
 * Case-insensitive Accept header matcher for text/markdown that respects
 * quality-factor rejection (`text/markdown;q=0` or `text/markdown; q=0.0`) so
 * `Accept: text/html, text/markdown;q=0` and standard browser requests always
 * receive HTML. Character classes ensure identical parsing across Node.js
 * RegExp and Vercel Edge routers without inline `(?i)` flag syntax errors.
 */
const MARKDOWN_ACCEPT_REGEX =
  '.*[tT][eE][xX][tT]/[mM][aA][rR][kK][dD][oO][wW][nN](?!\\s*;\\s*[qQ]=0(?:\\.0+)?(?:\\s|,|$)).*'

const markdownHeaders = [
  { key: 'Content-Type', value: 'text/markdown; charset=utf-8' },
  { key: 'X-Robots-Tag', value: 'noindex' },
]

/*
 * Compatibility exception, kept deliberately narrow:
 *
 * Next.js 16 emits inline bootstrap/Flight payload scripts and this app has a
 * small pre-hydration theme bootstrap. A static nonce policy would require a
 * proxy-generated nonce, force these otherwise static routes dynamic, and must
 * be introduced only with a separately verified production migration. Until
 * then, `unsafe-inline` is limited to scripts and no third-party script origin
 * is allowed in production. Inline event handlers stay blocked explicitly.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  'block-all-mixed-content',
  "connect-src 'self' https://vitals.vercel-insights.com",
  "font-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "img-src 'self' data: blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "script-src-attr 'none'",
  "style-src 'self'",
  // Next Image emits safe per-element presentation styles (including its
  // intrinsic-size fallback). Allow attributes only; style elements remain
  // restricted to same-origin stylesheets.
  "style-src-attr 'unsafe-inline'",
  "style-src-elem 'self'",
  'upgrade-insecure-requests',
  "worker-src 'self'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'Origin-Agent-Cluster', value: '?1' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), autoplay=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), picture-in-picture=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()',
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
]

const apiCorsHeaders = [
  // The newsletter endpoint is same-origin only. It deliberately has no
  // OPTIONS handler, so cross-origin JSON requests fail preflight; this exact
  // origin value also prevents a hosting-layer wildcard from widening the API.
  { key: 'Access-Control-Allow-Origin', value: canonicalOrigin },
  { key: 'Access-Control-Allow-Methods', value: 'POST' },
  { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31_536_000,
    deviceSizes: [360, 640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [96, 160, 240, 320, 480],
  },
  async rewrites() {
    return {
      beforeFiles: AEO_MIRROR_ROUTES.map(({ source, md }) => ({
        source,
        has: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT_REGEX }],
        destination: md,
      })),
    }
  },
  async headers() {
    return [
      // This includes rendered pages, 404s, manifest.webmanifest, and public
      // assets. CORS is intentionally absent from the public document surface.
      { source: '/(.*)', headers: securityHeaders },
      // Only the same-origin newsletter endpoint carries CORS response
      // headers. Sensitive operational routes (such as IndexNow) inherit the
      // security baseline but are deliberately not browser-callable across
      // origins.
      { source: '/api/newsletter', headers: [...securityHeaders, ...apiCorsHeaders] },
      // A worker must be checked for updates on every navigation. The worker
      // itself owns a versioned, immutable-asset-only cache.
      {
        source: '/sw.js',
        headers: [
          ...securityHeaders,
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [
          ...securityHeaders,
          { key: 'Cache-Control', value: 'no-cache' },
        ],
      },
      // Advertise alternate Markdown mirrors and Accept negotiation strictly on
      // published indexable routes (never /saved or /api).
      ...AEO_MIRROR_ROUTES.map(({ source, md }) => ({
        source,
        headers: [
          {
            key: 'Link',
            value: `<${canonicalOrigin}${md}>; rel="alternate"; type="text/markdown"`,
          },
          { key: 'Vary', value: 'Accept' },
        ],
      })),
      ...AEO_MIRROR_ROUTES.map(({ source }) => ({
        source,
        has: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT_REGEX }],
        headers: markdownHeaders,
      })),
      {
        source: '/:path*.md',
        headers: markdownHeaders,
      },
      {
        source: '/llms.txt',
        headers: markdownHeaders,
      },
    ]
  },
}

export default nextConfig
