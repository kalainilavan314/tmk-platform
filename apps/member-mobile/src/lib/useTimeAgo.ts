import { useTranslation } from 'react-i18next';

import { formatDayMonth, useLanguage } from '@my-people/mobile-ui';

const MINUTE_MS = 60_000;
const DAYS_SHOWN = 7;

/**
 * Figma's "2 hours ago" / "2 days ago" (H01 Official updates, H05 issue cards); after a week the day
 * and month instead ("20 Nov"), since a count of days stops meaning much.
 */
export function useTimeAgo(): (iso: string) => string {
  const { t } = useTranslation();
  const language = useLanguage();
  return (iso: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / MINUTE_MS));
    if (minutes < 1) return t('m.inbox.justNow');
    if (minutes < 60) return t('m.inbox.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('m.inbox.hoursAgo', { count: hours });
    const days = Math.floor(hours / 24);
    if (days < DAYS_SHOWN) return t('m.inbox.daysAgo', { count: days });
    return formatDayMonth(iso, language);
  };
}
