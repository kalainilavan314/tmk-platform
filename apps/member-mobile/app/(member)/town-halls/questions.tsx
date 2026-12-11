import type { TownHallQuestion } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FigmaSearch } from '@/components/FigmaSearch';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel } from '@/features/identity/parts';
import { Segmented } from '@/features/profile/parts';
import { AskQuestion } from '@/features/townhalls/AskQuestion';
import { QuestionItem } from '@/features/townhalls/QuestionItem';
import { api } from '@/lib/api';

const SEARCH_DELAY_MS = 400;

type Order = 'top' | 'new' | 'mine';

/**
 * M22 Questions: Top (most votes), New and Mine, a search over the questions, and "Your question"
 * with Send question at the foot while the session is scheduled or live. A member's own question waits
 * for a moderator before anyone else sees it (FR-THL-004).
 */
export default function TownHallQuestionsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order>('top');
  const [text, setText] = useState('');
  const [words, setWords] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setWords(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const session = useApiQuery(() => api().getTownHall(id, words || undefined), [id, words]);
  useReloadOnFocus(session.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/town-halls/[id]', params: { id } }));
  const data = session.data;
  const open = data?.state === 'scheduled' || data?.state === 'live';
  const approved = data?.questions.filter((question) => question.state === 'approved') ?? [];
  let subtitle: string | undefined;
  if (data) {
    const count = t('m.townHalls.questionCount', { count: approved.length });
    subtitle = data.state === 'live' ? `${t('m.townHalls.liveNow')} · ${count}` : count;
  }

  const shown = (questions: TownHallQuestion[]) => {
    if (order === 'mine') return questions.filter((question) => question.mine);
    const others = questions.filter((question) => question.state === 'approved');
    if (order === 'new') return others.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return others.sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  };

  return (
    <StepScreen
      title={t('m.townHalls.questions')}
      subtitle={subtitle}
      steps={0}
      current={0}
      panelTop={53}
      gap={12}
      onBack={back}
      onRefresh={session.reload}
      refreshing={session.loading && data !== undefined}
      footer={open && data ? <AskQuestion townHallId={data.id} onAsked={session.reload} /> : undefined}>
      <Segmented
        label={t('m.townHalls.questions')}
        selected={order}
        onSelect={setOrder}
        options={[
          { key: 'top', label: t('m.townHalls.top') },
          { key: 'new', label: t('m.townHalls.newest') },
          { key: 'mine', label: t('m.townHalls.mine') },
        ]}
      />
      <FigmaSearch value={text} onChangeText={setText} onSubmit={() => setWords(text.trim())} placeholder={t('m.townHalls.searchQuestions')} />
      <FeatureQueryView feature="townHalls" query={session}>
        {(found) => {
          const list = shown([...found.questions]);
          const waiting = found.questions.some((question) => question.mine && question.state === 'pending');
          let empty = t('m.townHalls.noQuestions');
          if (words) empty = t('m.townHalls.noMatches');
          else if (order === 'mine') empty = t('m.townHalls.noMine');
          return (
            <>
              {list.length === 0 ? (
                <Label size={14} color={colors.textMuted}>
                  {empty}
                </Label>
              ) : (
                list.map((question) => <QuestionItem key={question.id} question={question} canVote={open} onChanged={session.reload} />)
              )}
              {waiting ? <Panel tone="amber">{`${t('m.townHalls.withModerator')}\n${t('m.townHalls.appearsOnceApproved')}`}</Panel> : null}
            </>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}
