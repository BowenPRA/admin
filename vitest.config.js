import process from 'node:process'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// The tests never reach the live database: the two settings are blanked, so lib/db.js uses its
// offline store. TZ is PRA's own, because most date bugs only show in the time zone people work in.
process.env.TZ = 'Asia/Ho_Chi_Minh'
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['tests/setup.js'],
    maxWorkers: 2, // the laptop has 8 GB: more at once can run it out of memory
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_SUPABASE_ANON_KEY: '' },
  },
})
