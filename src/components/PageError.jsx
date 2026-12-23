import { Component } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { useT } from '../lib/i18n'

/**
 * What a person sees when a page stops working, instead of a blank screen. In the app the menu
 * stays, and opening another page (`where` changes) clears it.
 */
export default class PageError extends Component {
  state = { error: null, where: this.props.where }

  static getDerivedStateFromError(error) { return { error } }

  static getDerivedStateFromProps(props, state) {
    return props.where === state.where ? null : { error: null, where: props.where }
  }

  componentDidCatch(error, info) { console.error('The Current: this page stopped working.', error, info.componentStack) }

  render() { return this.state.error ? <Message error={this.state.error} /> : this.props.children }
}

function Message({ error }) {
  const { t } = useT()
  return (
    <div role="alert" className="card mx-auto my-10 max-w-lg p-6">
      <h1 className="flex items-center gap-2 text-lg font-bold text-slate-800"><AlertTriangle size={20} className="flex-none text-amber-500" /> {t('pageErrorTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600">{t('pageErrorText')}</p>
      <p className="mt-3 break-words rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500">{error?.message || String(error)}</p>
      <button type="button" className="btn-primary mt-4" onClick={() => window.location.reload()}><RotateCcw size={16} /> {t('pageReload')}</button>
    </div>
  )
}
