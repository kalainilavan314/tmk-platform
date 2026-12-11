import type { HouseholdLogEntry } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { formatDate, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { TickTimeline } from '@/components/TickTimeline';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

/**
 * M10's consent history: every change to the household, for its confirmed adults: what changed, who and
 * when. A caseworker is never named, and someone who has left is shown only as a former member.
 */
export function HouseholdHistory({ version }: { version: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const query = useApiQuery(() => api().getHouseholdLog(), [version]);
  const who = (entry: HouseholdLogEntry) =>
    entry.actor === 'household_member' && entry.actorName
      ? entry.actorName
      : t(`m.household.logActors.${entry.actor === 'household_member' ? 'former_member' : entry.actor}`);

  return (
    <QueryView query={query}>
      {(entries) =>
        entries.length === 0 ? (
          <Label size={13} color={colors.textMuted}>
            {t('m.household.noHistory')}
          </Label>
        ) : (
          <TickTimeline
            steps={entries.map((entry) => ({
              title: t(`m.household.logActions.${entry.action}`),
              detail: `${formatDate(entry.createdAt, language)} · ${who(entry)}`,
              done: true,
            }))}
          />
        )
      }
    </QueryView>
  );
}
