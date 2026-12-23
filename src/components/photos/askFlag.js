import { flagText } from '../../lib/eventPhotos'

/** Asked before a photo with a "Check before use" flag is ticked as checked: the question names the flag. True when it may be ticked. */
export function askFlag(t, photo) {
  const flag = flagText(photo)
  return !flag || window.confirm(t('phFlagConfirm', { title: photo.title || photo.code, flag }))
}
