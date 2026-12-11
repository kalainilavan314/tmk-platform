import Ionicons from '@expo/vector-icons/Ionicons';
import type { TownHallSession } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  figmaStyles,
  formatDateTime,
  formatSpan,
  px,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { Collapsible } from '@/components/Collapsible';
import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill, PlainButton, RedButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { readOutcomes, STATE_PILL } from '@/features/townhalls/labels';
import { QuestionItem } from '@/features/townhalls/QuestionItem';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** How many questions M21 shows under "Up next" before "All questions". */
const TOP_QUESTIONS = 3;

/**
 * M21 Town hall: the stream (or the recording afterwards) in Figma's media block, Video / Audio only /
 * Tamil captions, the session's details, a reminder while it is scheduled, the top questions with
 * votes, and afterwards transcripts and outcomes. "Ask a question" and "All questions" open M22.
 * Figma's "Being answered now" is not built: the session does not record which question is current.
 */
export default function TownHallScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useApiQuery(() => api().getTownHall(id), [id]);
  useReloadOnFocus(session.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/town-halls'));
  const data = session.data;
  const open = data?.state === 'scheduled' || data?.state === 'live';
  const questions = () => router.push({ pathname: '/town-halls/questions', params: { id } });

  let action;
  if (data?.state === 'live') action = <Pill tone="red" label={`• ${t('m.townHalls.liveBadge')}`} />;
  else if (data) action = <Pill tone={STATE_PILL[data.state]} label={t(`m.townHalls.state_${data.state}`)} />;

  return (
    <StepScreen
      title={t('m.townHalls.sessionTitle')}
      subtitle={data ? localized(data.titleEn, data.titleTa) : undefined}
      steps={0}
      current={0}
      panelTop={0}
      gap={18}
      onBack={back}
      action={action}
      onRefresh={session.reload}
      refreshing={session.loading && data !== undefined}
      footer={open ? <RedButton label={t('m.townHalls.askAQuestion')} icon="chatbox-ellipses-outline" onPress={questions} /> : undefined}>
      <FeatureQueryView feature="townHalls" query={session}>
        {(found) => <SessionBody session={found} reload={session.reload} onQuestions={questions} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function SessionBody({ session, reload, onQuestions }: { session: TownHallSession; reload: () => void; onQuestions: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const remind = useApiAction(async (on: boolean) => {
    await api().setTownHallReminder(session.id, on);
    reload();
  });
  const live = session.state === 'live';
  const past = session.state === 'ended';
  const open = session.state === 'scheduled' || live;
  const media = live ? session.streamUrl : past ? session.recordingUrl : null;
  const top = session.questions
    .filter((question) => question.state === 'approved')
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    .slice(0, TOP_QUESTIONS);
  const outcomes = readOutcomes(session.outcomes);
  const facts: [string, string][] = [
    [t('m.townHalls.when'), `${formatDateTime(session.startsAt, language)} (${formatSpan(session.startsAt, session.endsAt, language)})`],
    [t('m.townHalls.speakers'), localized(session.speakersEn, session.speakersTa)],
    [t('m.townHalls.language'), t(`m.townHalls.language_${session.language}`)],
    [t('m.townHalls.reference'), session.sessionRef],
  ];

  let mediaWords = t('m.townHalls.streamLater');
  if (live) mediaWords = t('m.townHalls.noStreamYet');
  if (past) mediaWords = t('m.townHalls.noRecording');
  if (session.state === 'cancelled') mediaWords = t('m.townHalls.state_cancelled');

  return (
    <>
      <Pressable
        onPress={media ? () => void Linking.openURL(media) : undefined}
        disabled={!media}
        accessibilityRole="button"
        accessibilityLabel={media ? (live ? t('m.townHalls.watch') : t('m.townHalls.recording')) : mediaWords}
        style={({ pressed }) => [styles.media, pressed && styles.pressed]}>
        {media ? (
          <View style={styles.play}>
            <Ionicons name="play" size={px(26)} color={identityColors.dangerPanel} accessible={false} />
          </View>
        ) : (
          <Label size={14} color={colors.textMuted} style={styles.mediaWords}>
            {mediaWords}
          </Label>
        )}
      </Pressable>

      <View style={styles.page}>
        {live && (session.streamUrl || session.audioUrl || session.captionsUrl) ? (
          <View style={styles.chips}>
            {session.streamUrl ? <FilterChip label={t('m.townHalls.video')} selected onPress={() => void Linking.openURL(session.streamUrl ?? '')} /> : null}
            {session.audioUrl ? <FilterChip label={t('m.townHalls.audioOnly')} selected={false} onPress={() => void Linking.openURL(session.audioUrl ?? '')} /> : null}
            {session.captionsUrl ? <FilterChip label={t('m.townHalls.captions')} selected={false} onPress={() => void Linking.openURL(session.captionsUrl ?? '')} /> : null}
          </View>
        ) : null}

        <Label size={14} color={colors.textMuted}>
          {localized(session.descriptionEn, session.descriptionTa)}
        </Label>
        <Card style={styles.facts}>
          {facts.map(([label, value], index) => (
            <Fragment key={label}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
                <Label size={14} color={colors.textMuted}>
                  {label}
                </Label>
                <Label size={14} weight={700} style={styles.value}>
                  {value}
                </Label>
              </View>
            </Fragment>
          ))}
        </Card>
        {session.cancelReason ? <Panel tone="amber">{`${t('m.townHalls.cancelReason')}: ${session.cancelReason}`}</Panel> : null}

        {session.state === 'scheduled' ? (
          <>
            <SettingsCard rows={[{ title: t('m.townHalls.remindMe'), icon: 'notifications-outline', toggle: { value: session.reminded, onChange: (on) => void remind.run(on), disabled: remind.busy } }]} />
            {remind.error ? (
              <Label size={13} weight={500} color={colors.error}>
                {errorMessage(t, remind.error, 'townHalls')}
              </Label>
            ) : null}
          </>
        ) : null}

        {past ? <PastSession session={session} outcomes={outcomes} /> : null}

        <View style={styles.heading}>
          <Label size={15} weight={700} color={identityColors.sectionLabel} style={styles.flex}>
            {open ? t('m.townHalls.upNext') : t('m.townHalls.questions')}
          </Label>
          <Pressable onPress={onQuestions} accessibilityRole="link" hitSlop={8}>
            <Label size={15} weight={700} color={colors.primary}>
              {t('m.townHalls.allQuestions')}
            </Label>
          </Pressable>
        </View>
        {top.length === 0 ? (
          <Label size={14} color={colors.textMuted}>
            {t('m.townHalls.noQuestions')}
          </Label>
        ) : (
          top.map((question) => <QuestionItem key={question.id} question={question} canVote={open} onChanged={reload} />)
        )}
      </View>
    </>
  );
}

function PastSession({ session, outcomes }: { session: TownHallSession; outcomes: ReturnType<typeof readOutcomes> }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <>
      {session.transcriptTa ? (
        <Collapsible title={t('m.townHalls.transcriptTa')}>
          <Label size={14}>
            {session.transcriptTa}
          </Label>
        </Collapsible>
      ) : null}
      {session.transcriptEn ? (
        <Collapsible title={t('m.townHalls.transcriptEn')}>
          <Label size={14}>
            {session.transcriptEn}
          </Label>
        </Collapsible>
      ) : null}
      {outcomes.length > 0 ? (
        <>
          <SectionTitle>{t('m.townHalls.outcomes')}</SectionTitle>
          <Card style={styles.facts}>
            {outcomes.map((outcome, index) => (
              <Fragment key={`${outcome.textEn}-${index}`}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.outcome}>
                  <Label size={14}>{localized(outcome.textEn, outcome.textTa)}</Label>
                  {outcome.caseNumber && outcome.caseId ? (
                    <PlainButton
                      label={t('m.townHalls.viewCase', { number: outcome.caseNumber })}
                      icon="document-text-outline"
                      onPress={() => router.push({ pathname: '/issues/[id]', params: { id: outcome.caseId ?? '' } })}
                    />
                  ) : null}
                  {outcome.caseNumber && !outcome.caseId ? (
                    <Label size={13} color={colors.textMuted}>
                      {t('m.townHalls.caseNumber', { number: outcome.caseNumber })}
                    </Label>
                  ) : null}
                  {outcome.promiseId ? (
                    <PlainButton
                      label={t('m.townHalls.viewPromise')}
                      icon="flag-outline"
                      onPress={() => router.push({ pathname: '/promises/[id]', params: { id: outcome.promiseId ?? '' } })}
                    />
                  ) : null}
                </View>
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}
      <Panel tone="grey">{t('m.townHalls.writtenReplies')}</Panel>
    </>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  media: { height: 248, marginHorizontal: -29, backgroundColor: identityColors.dangerPanel, alignItems: 'center', justifyContent: 'center' },
  mediaWords: { paddingHorizontal: 40, textAlign: 'center' },
  play: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  page: { gap: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  value: { flex: 1, textAlign: 'right' },
  heading: { flexDirection: 'row', alignItems: 'center' },
  outcome: { gap: 8, paddingVertical: 8 },
});
