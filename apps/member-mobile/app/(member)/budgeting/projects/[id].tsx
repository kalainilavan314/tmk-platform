import type { BudgetProject } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Pill } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { rupees } from '@/features/proposals/labels';
import { api } from '@/lib/api';

/**
 * M25 Project: a development proposal approved for planning, with its category, title, summary, the
 * facts card (estimated cost, area, votes, rank), the recorded financial and legal reviews
 * (FR-PBG-002), the proposal it came from, and once certified and funded its allocation, every
 * spending entry with its evidence and the completion evidence (FR-PBG-008). Figma's households
 * served, time to build, upkeep, feasibility file and "Add to my ballot" are not built: projects do not
 * carry them, and choices are made on the ballot (M26).
 */
export default function BudgetProjectScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = useApiQuery(() => api().getBudgetProject(id), [id]);
  useReloadOnFocus(project.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/budgeting'));
  const ref = project.data?.proposalRef;
  return (
    <StepScreen
      title={ref ? t('m.budgeting.projectWithRef', { ref }) : t('m.budgeting.projectTitle')}
      steps={0}
      current={0}
      panelTop={32}
      gap={14}
      onBack={back}
      onRefresh={project.reload}
      refreshing={project.loading && project.data !== undefined}>
      <FeatureQueryView feature="budgeting" query={project}>
        {(data) => <ProjectBody project={data} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <Card style={styles.facts}>
      {rows.map(([label, value], index) => (
        <Fragment key={label}>
          {index > 0 ? <Divider /> : null}
          <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
            <Label size={14} color={colors.textMuted}>
              {label}
            </Label>
            <Label size={14} weight={700} color={identityColors.black} style={styles.value}>
              {value}
            </Label>
          </View>
        </Fragment>
      ))}
    </Card>
  );
}

function ProjectBody({ project }: { project: BudgetProject }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const areaName = useAreaName(project.areaKey);
  const certified = project.funded !== null && project.funded !== undefined;
  const reviews = [
    { key: 'financial', label: t('m.budgeting.financialReview'), review: project.financialReview },
    { key: 'legal', label: t('m.budgeting.legalReview'), review: project.legalReview },
  ].filter((item) => item.review);
  const facts: [string, string][] = [[t('m.budgeting.estimatedCost'), rupees(project.estimatedCost, language)]];
  if (areaName) facts.push([t('m.budgeting.area'), areaName]);
  if (project.votes !== null && project.votes !== undefined) facts.push([t('m.budgeting.votes'), String(project.votes)]);
  if (project.rank) facts.push([t('m.budgeting.rankLabel'), String(project.rank)]);

  return (
    <>
      <View style={styles.media}>
        <Pill tone="blue" label={t(`m.proposals.category_${project.category}`)} />
        {certified ? <Pill tone={project.funded ? 'green' : 'grey'} label={project.funded ? t('m.budgeting.funded') : t('m.budgeting.notFunded')} /> : null}
      </View>
      <Label size={26} weight={700} header>
        {localized(project.titleEn, project.titleTa)}
      </Label>
      <Label size={14} color={colors.textMuted}>
        {localized(project.summaryEn, project.summaryTa)}
      </Label>
      <Facts rows={facts} />
      <SettingsCard
        rows={[
          {
            title: localized(project.cycleTitleEn, project.cycleTitleTa),
            detail: t('m.budgeting.partOfCycle'),
            icon: 'wallet-outline',
            onPress: () => router.push({ pathname: '/budgeting/[id]', params: { id: project.cycleId } }),
          },
        ]}
      />

      {reviews.length > 0 ? (
        <>
          <SectionTitle>{t('m.budgeting.reviewsTitle')}</SectionTitle>
          <Card style={styles.list}>
            {reviews.map(({ key, label, review }, index) =>
              review ? (
                <Fragment key={key}>
                  {index > 0 ? <Divider /> : null}
                  <View style={styles.entry}>
                    <Label size={14} weight={700}>
                      {label}
                    </Label>
                    <Label size={14}>{localized(review.noteEn, review.noteTa)}</Label>
                    <Label size={12} color={colors.textMuted}>
                      {t('m.budgeting.reviewRecorded', { ref: review.reference, date: formatDate(review.recordedAt, language) })}
                    </Label>
                  </View>
                </Fragment>
              ) : null,
            )}
          </Card>
        </>
      ) : null}

      <SectionTitle>{t('m.budgeting.proposal')}</SectionTitle>
      <Label size={13} color={colors.textMuted}>
        {`${t('m.budgeting.fromProposal')} · ${project.proposalRef}`}
      </Label>
      <Card style={styles.list}>
        {[
          [t('m.budgeting.problem'), project.problem],
          [t('m.budgeting.solution'), project.solution],
          [t('m.budgeting.benefit'), project.benefit],
        ].map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.entry}>
              <Label size={13} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={14}>{value}</Label>
            </View>
          </Fragment>
        ))}
      </Card>

      {project.allocated ? <Funding project={project} /> : null}
    </>
  );
}

/** FR-PBG-008: what was allocated, every spending entry with its evidence, and completion. */
function Funding({ project }: { project: BudgetProject }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  return (
    <>
      <SectionTitle>{t('m.budgeting.fundingTitle')}</SectionTitle>
      <View style={styles.pills}>
        {project.completion ? (
          <Pill tone="green" tick label={t('m.budgeting.completedOn', { date: formatDate(project.completion.completedOn, language) })} />
        ) : (
          <Pill tone="amber" label={t('m.budgeting.inProgress')} />
        )}
      </View>
      <Facts
        rows={[
          [t('m.budgeting.allocated'), rupees(project.allocated ?? 0, language)],
          [t('m.budgeting.spent'), rupees(project.spent, language)],
        ]}
      />
      {project.completion ? (
        <Card style={styles.list}>
          <View style={styles.entry}>
            {project.completion.noteEn ? <Label size={14}>{localized(project.completion.noteEn, project.completion.noteTa ?? '')}</Label> : null}
            <Label size={12} color={colors.textMuted}>
              {t('m.budgeting.evidence', { ref: project.completion.evidenceRef })}
            </Label>
          </View>
        </Card>
      ) : null}
      <Label size={15} weight={700} color={identityColors.sectionLabel}>
        {t('m.budgeting.spending')}
      </Label>
      {project.expenditures.length === 0 ? (
        <Label size={14} color={colors.textMuted}>
          {t('m.budgeting.noSpending')}
        </Label>
      ) : (
        <Card style={styles.list}>
          {project.expenditures.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.entry}>
                <Label size={14} weight={700}>{`${rupees(item.amount, language)} · ${formatDate(item.spentOn, language)}`}</Label>
                <Label size={14}>{localized(item.descriptionEn, item.descriptionTa)}</Label>
                <Label size={12} color={colors.textMuted}>
                  {t('m.budgeting.evidence', { ref: item.evidenceRef })}
                </Label>
              </View>
            </Fragment>
          ))}
        </Card>
      )}
    </>
  );
}

const styles = figmaStyles({
  media: { height: 140, borderRadius: 15, backgroundColor: identityColors.dangerPanel, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  pills: { flexDirection: 'row' },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  value: { flex: 1, textAlign: 'right' },
  list: { paddingHorizontal: 12, paddingVertical: 6 },
  entry: { gap: 4, paddingVertical: 6 },
});
