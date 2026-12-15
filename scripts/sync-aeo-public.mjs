#!/usr/bin/env node
/**
 * Sync or verify compiled canonical Markdown mirrors and llms.txt between
 * dist-aeo/_aeo_kv/ and public/ so Vercel serves them natively with HTTP 200.
 *
 * Usage:
 *   node scripts/sync-aeo-public.mjs          # copy compiled mirrors into public/
 *   node scripts/sync-aeo-public.mjs --check  # fail if public/ mirrors differ byte-for-byte
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kvDir = join(root, 'dist-aeo', '_aeo_kv')
const publicDir = join(root, 'public')
const config = JSON.parse(readFileSync(join(root, 'aeo.config.json'), 'utf8'))
const checkOnly = process.argv.includes('--check')

const targets = ['llms.txt']
for (const page of config.pages ?? []) {
  const mdRel = page.path === '/' ? 'index.md' : `${page.path.replace(/^\/+/, '')}.md`
  targets.push(mdRel)
}

let failures = 0
for (const rel of targets) {
  const src = join(kvDir, rel)
  const dest = join(publicDir, rel)
  if (!existsSync(src)) {
    console.error(`FAIL: missing compiled mirror ${src}. Run scripts/compile_md_mirrors.py first.`)
    process.exit(1)
  }
  if (checkOnly) {
    if (!existsSync(dest)) {
      console.error(`FAIL: missing committed public mirror ${dest}`)
      failures += 1
      continue
    }
    const expected = readFileSync(src)
    const actual = readFileSync(dest)
    if (!expected.equals(actual)) {
      console.error(`FAIL: byte parity mismatch between dist-aeo/_aeo_kv/${rel} and public/${rel}`)
      failures += 1
    }
  } else {
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(src, dest)
  }
}

if (checkOnly) {
  if (failures > 0) {
    console.error(`AEO public mirror parity check FAILED (${failures} mismatch(es)). Run node scripts/sync-aeo-public.mjs.`)
    process.exit(1)
  }
  console.log(`OK: verified exact byte parity across ${targets.length} committed public/ AEO Markdown files (llms.txt + ${targets.length - 1} route mirrors)`)
} else {
  console.log(`Synced ${targets.length} static AEO Markdown files (llms.txt + ${targets.length - 1} route mirrors) into public/`)
}
