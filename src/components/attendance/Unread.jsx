import { useT } from '../../lib/i18n'

/** The marks could not be read: shown in place of a register that would look as if nobody were marked. */
export function Unread({ onRetry }) {
  const { t, lang } = useT()
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 text-sm text-red-600">
      {t('errorLoad')} <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={onRetry}>{lang === 'vi' ? 'Thử lại' : 'Try again'}</button>
    </div>
  )
}
