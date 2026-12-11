import type { PromiseDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Panel } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { PromiseFeedback } from '@/features/promises/PromiseFeedback';
import { PromiseKindTag, PromiseStatusTag } from '@/features/promises/PromiseTags';
import { PromiseUpdates } from '@/features/promises/PromiseUpdates';
import { api } from '@/lib/api';

/**
 * M19 Promise detail: status and kind, the title and description, the facts card (made on, made by,
 * area, target date, source, measurable target, last verified), the reason and what is holding it up,
 * milestones, the progress record and moderated feedback with the office's replies (FR-PRM-005, 006).
 * Figma's Follow and Share buttons are not built: promises have no following yet.
 */
export default function PromiseScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const promise = useApiQuery(() => api().getPromise(id), [id]);
  useReloadOnFocus(promise.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/promises'));
  const ref = promise.data?.promiseRef;
  return (
    <StepScreen
      title={ref ? t('m.promises.titleWithRef', { ref }) : t('m.promises.detailTitle')}
      steps={0}
      current={0}
      panelTop={45}
      gap={16}
      onBack={back}
      onRefresh={promise.reload}
      refreshing={promise.loading && promise.data !== undefined}>
      <FeatureQueryView feature="promises" query={promise}>
        {(data) => <PromiseBody promise={data} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function PromiseBody({ promise }: { promise: PromiseDetail }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const areaName = useAreaName(promise.areaKey);
  const blockers = promise.blockersEn ? localized(promise.blockersEn, promise.blockersTa ?? '') : null;
  // Withdrawn and Blocked carry a public reason in both languages (older ones in English only).
  const statusReason = promise.statusReason ? localized(promise.statusReason, promise.statusReasonTa ?? '') : null;
  const facts: [string, string, boolean?][] = [
    [t('m.promises.madeOn'), formatDate(promise.sourcePublishedOn, language)],
    [t('m.promises.madeBy'), localized(promise.officeEn, promise.officeTa)],
    ...(areaName ? ([[t('m.promises.area'), areaName]] as [string, string][]) : []),
    [t('m.promises.plannedStart'), formatDate(promise.plannedStart, language)],
    [t('m.promises.targetDate'), formatDate(promise.dueDate, language)],
    [t('m.promises.source'), promise.sourceReference, true],
    [t('m.promises.lastVerified'), promise.lastVerifiedAt ? formatDate(promise.lastVerifiedAt, language) : t('m.promises.notVerifiedYet')],
  ];

  return (
    <>
      <View style={styles.pills}>
        <PromiseStatusTag status={promise.status} />
        <PromiseKindTag kind={promise.kind} />
      </View>
      <Label size={26} weight={700} header>
        {localized(promise.titleEn, promise.titleTa)}
      </Label>
      <Label size={14} color={colors.textMuted}>
        {`${t(`m.promises.theme_${promise.theme}`)} · ${localized(promise.descriptionEn, promise.descriptionTa)}`}
      </Label>

      <Card style={styles.facts}>
        {facts.map(([label, value, red], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
              <Label size={14} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={14} weight={700} color={red ? colors.primary : identityColors.black} style={styles.value}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </Card>

      <Panel tone="info" icon="flag-outline">{`${t('m.promises.target')}: ${localized(promise.targetEn, promise.targetTa)}`}</Panel>
      {statusReason || blockers ? (
        <Panel tone="amber">
          {[statusReason ? `${t('m.promises.statusReason')}: ${statusReason}` : null, blockers ? `${t('m.promises.blockers')}: ${blockers}` : null]
            .filter(Boolean)
            .join('\n')}
        </Panel>
      ) : null}

      {promise.milestones.length > 0 ? (
        <>
          <SectionTitle>{t('m.promises.milestones')}</SectionTitle>
          <Card style={styles.facts}>
            {promise.milestones.map((milestone, index) => (
              <Fragment key={`${milestone.titleEn}-${index}`}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.milestone}>
                  <Label size={14} weight={700}>
                    {localized(milestone.titleEn, milestone.titleTa)}
                  </Label>
                  {milestone.dueDate ? (
                    <Label size={12} color={colors.textMuted}>
                      {t('m.promises.dueOn', { date: formatDate(milestone.dueDate, language) })}
                    </Label>
                  ) : null}
                </View>
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle>{t('m.promises.progressRecord')}</SectionTitle>
      <PromiseUpdates updates={promise.updates} status={promise.status} />
      <Panel tone="grey">{t('m.promises.neverDeleted')}</Panel>

      <PromiseFeedback promiseId={promise.id} feedback={promise.feedback} />
    </>
  );
}

const styles = figmaStyles({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  value: { flex: 1, textAlign: 'right' },
  milestone: { gap: 2, paddingVertical: 8 },
});
