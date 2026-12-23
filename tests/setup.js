// Every test file starts with an empty browser store, so lib/db.js runs in offline mode
// (no .env, no network) and one test's rows never reach another's.
import { beforeEach } from 'vitest'

class Store {
  #m = new Map()
  get length() { return this.#m.size }
  key(i) { return [...this.#m.keys()][i] ?? null }
  getItem(k) { return this.#m.has(String(k)) ? this.#m.get(String(k)) : null }
  setItem(k, v) { this.#m.set(String(k), String(v)) }
  removeItem(k) { this.#m.delete(String(k)) }
  clear() { this.#m.clear() }
}
globalThis.localStorage ??= new Store()
globalThis.sessionStorage ??= new Store()
beforeEach(() => { globalThis.localStorage.clear?.(); globalThis.sessionStorage.clear?.() })
