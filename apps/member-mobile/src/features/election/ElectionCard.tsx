import type { ElectionBanner, ElectionNotice } from '@my-people/api-client';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, Divider, Label, Panel, Pill, PlainButton } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';

import { openOfficialLink } from './openOfficialLink';

/**
 * One election running for the member's area (FR-ELX-001, 004; NFR-ELC-06), as M29's cream polling-day
 * card: the label, the polling day and countdown from the Election Commission's publication, cited
 * with its document and time; the silence period when in force; and the notices published for it,
 * each labelled with where it came from.
 */
export function ElectionCard({ election }: { election: ElectionBanner }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  return (
    <>
      <View style={styles.polling}>
        <Pill tone="grey" label={localized(election.labelEn, election.labelTa)} />
        <Label size={15} weight={700} color={identityColors.amberText}>
          {`${localized(election.titleEn, election.titleTa)} · ${t('m.election.pollingDay')}`}
        </Label>
        <Label size={26} weight={700} color={identityColors.amberText} header>
          {formatDate(election.pollingDay, language)}
        </Label>
        <Label size={15} weight={600} color={colors.primary}>
          {election.daysToPolling === 0 ? t('m.election.pollingToday') : t('m.election.countdown', { count: election.daysToPolling })}
        </Label>
        <Label size={13}>{`${t('m.election.source')}: ${election.sourceReference}`}</Label>
        <Label size={13} color={colors.textMuted}>
          {t('m.election.sourcePublished', { date: formatDateTime(election.sourcePublishedAt, language) })}
        </Label>
        <PlainButton label={t('m.election.openSource')} icon="document-text-outline" onPress={() => openOfficialLink(t, election.sourceUrl)} />
      </View>
      {election.inSilence ? (
        <Panel tone="amber">{`${t('m.election.silenceTitle')}\n${t('m.election.silenceBody', { time: formatDateTime(election.silenceEndsAt, language) })}`}</Panel>
      ) : null}
      {election.notices.length > 0 ? (
        <>
          <SectionTitle>{t('m.election.notices')}</SectionTitle>
          <Card style={styles.list}>
            {election.notices.map((notice, index) => (
              <Fragment key={notice.id}>
                {index > 0 ? <Divider /> : null}
                <NoticeItem notice={notice} />
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

function NoticeItem({ notice }: { notice: ElectionNotice }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const meta = [
    notice.documentReference ? `${t('m.election.documentReference')}: ${notice.documentReference}` : null,
    t('m.election.sourcePublished', { date: formatDateTime(notice.sourcePublishedAt ?? notice.publishedAt, language) }),
  ];
  return (
    <View style={styles.notice}>
      <Pill tone="grey" label={localized(notice.labelEn, notice.labelTa)} />
      <Label size={15} weight={700}>
        {localized(notice.titleEn, notice.titleTa)}
      </Label>
      <Label size={14}>{localized(notice.bodyEn, notice.bodyTa)}</Label>
      <Label size={12} color={colors.textMuted}>
        {meta.filter(Boolean).join(' · ')}
      </Label>
      {notice.sourceUrl ? <PlainButton label={t('m.election.openSource')} icon="document-text-outline" onPress={() => openOfficialLink(t, notice.sourceUrl ?? '')} /> : null}
    </View>
  );
}

const styles = figmaStyles({
  polling: {
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 18,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
  },
  list: { paddingHorizontal: 12, paddingVertical: 6 },
  notice: { gap: 6, paddingVertical: 8, alignItems: 'flex-start' },
});
