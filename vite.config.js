import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Every build carries version.json: the commit it was made from, and any file that was changed but not
// committed. So https://current.pra.edu.vn/version.json says what is live (`npm run status` reads it).
function versionFile() {
  const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd() } catch { return '' } }
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      const uncommitted = git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).map((l) => l.slice(3))
      const version = { commit: git('rev-parse', 'HEAD'), branch: git('rev-parse', '--abbrev-ref', 'HEAD'), built: new Date().toISOString(), uncommitted }
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify(version, null, 1)}\n` })
    },
  }
}

// GitHub Pages serves this repo at the custom domain https://current.pra.edu.vn/
// (public/CNAME keeps the domain across deploys). If the site ever goes back to
// https://bowenpra.github.io/admin/, set `base` to '/admin/' and delete public/CNAME.
export default defineConfig(({ command, mode }) => {
  // Without the Supabase settings the app runs in offline mode (data kept in
  // each browser only). On 19 October 2026 a deploy from the new laptop, which
  // had no .env yet, put the live site in offline mode, so a production build
  // without them now stops here instead.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (command === 'build' && mode === 'production' && !(env.VITE_SUPABASE_URL && (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY))) {
    throw new Error('No VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY in .env: this build would put the live site in offline mode. Copy .env.example to .env and fill it in from Supabase > Project Settings > API.')
  }
  return {
    plugins: [react(), versionFile()],
    base: '/',
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            // PDF libraries stay out of vendor so they load only when an invoice PDF is made or previewed
            if (id.includes('node_modules/pdfmake')) return 'pdfmake'
            if (id.includes('node_modules/pdfjs-dist')) return undefined // its own lazy chunk
            if (id.includes('node_modules/exceljs')) return 'exceljs' // only loads when a student list is exported
            if (id.includes('node_modules/xlsx')) return 'xlsx' // only loads when a spreadsheet is read or exported
            if (id.includes('node_modules/marked')) return undefined // goes with the Handbook page
            if (id.includes('node_modules/heic-to')) return 'heic-to' // 3 MB; only loads when an iPhone HEIC picture is read (lib/studentPhoto.js)
            if (id.includes('node_modules')) return 'vendor'
          },
        },
      },
      chunkSizeWarningLimit: 1200,
    },
  }
})
