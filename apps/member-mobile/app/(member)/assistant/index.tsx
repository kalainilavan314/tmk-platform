import Ionicons from '@expo/vector-icons/Ionicons';
import type { AssistantHome, AssistantLanguage, AssistantMessage } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  BareTextInput,
  confirmAction,
  figmaStyles,
  fontFamilyFor,
  formatDate,
  formatDateTime,
  px,
  useApiAction,
  useApiQuery,
  useLanguage,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { AnswerCard } from '@/features/assistant/AnswerCard';
import { exchanges, QUESTION_MAX } from '@/features/assistant/labels';
import { QuestionBubble } from '@/features/assistant/QuestionBubble';
import { Label, Panel, TextAction } from '@/features/identity/parts';
import { Segmented, SectionTitle, SettingsCard } from '@/features/profile/parts';
import { VoiceInput } from '@/features/voice/VoiceInput';
import { appendTranscript } from '@/features/voice/voiceTypes';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M28 Tamil AI assistant (FR-AIA-001 to 010). Answers come only from approved sources and cite them;
 * the "AI can be wrong" notice is always shown; a person is one tap away. While no AI service or no
 * approved model is configured, the screen says so and nothing the member types is sent anywhere.
 * Laid out as Figma's chat: the warning, the conversation, Talk to a person and earlier conversations,
 * and "Type here" with send and the microphone at the foot. The close tile starts a new conversation.
 */
export default function AssistantScreen() {
  const { t } = useTranslation();
  const { conversation } = useLocalSearchParams<{ conversation?: string }>();
  const home = useApiQuery(() => api().getAssistantHome());
  useReloadOnFocus(home.reload);
  if (home.data) return <AssistantChat home={home.data} openFirst={conversation ?? null} reloadHome={home.reload} />;
  return (
    <StepScreen title={t('m.assistant.title')} subtitle={t('m.assistant.subtitle')} steps={0} current={0} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <FeatureQueryView feature="assistant" query={home}>
        {() => null}
      </FeatureQueryView>
    </StepScreen>
  );
}

function AssistantChat({ home, openFirst, reloadHome }: { home: AssistantHome; openFirst: string | null; reloadHome: () => void }) {
  const { t } = useTranslation();
  const appLanguage = useLanguage();
  // Tamil by default (FR-AIA-001); the member may ask for English answers.
  const [language, setLanguage] = useState<AssistantLanguage>('ta');
  const [question, setQuestion] = useState('');
  const [showError, setShowError] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [deletesOn, setDeletesOn] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  const open = useApiAction(async (id: string) => {
    const loaded = await api().getAssistantConversation(id);
    setConversationId(loaded.id);
    setMessages(loaded.messages);
    setLanguage(loaded.language);
    setDeletesOn(loaded.deletedAfter);
    setDeleted(false);
  });
  const opened = useRef(false);
  useEffect(() => {
    if (openFirst && !opened.current) {
      opened.current = true;
      void open.run(openFirst);
    }
  }, [openFirst, open]);

  const ask = useApiAction(async () => {
    const result = await api().askAssistant({ text: question.trim(), language, conversationId });
    if (conversationId === null) setDeletesOn(null);
    setConversationId(result.conversationId);
    setMessages((current) => [...current, result.question, result.answer]);
    setQuestion('');
    setShowError(false);
    setDeleted(false);
    reloadHome();
  });

  const remove = useApiAction(async () => {
    if (!conversationId) return;
    const sure = await confirmAction({
      title: t('m.assistant.deleteTitle'),
      message: t('m.assistant.deleteBody'),
      confirmLabel: t('m.assistant.deleteConversation'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!sure) return;
    await api().deleteAssistantConversation(conversationId);
    startNew();
    setDeleted(true);
    reloadHome();
  });

  function startNew() {
    setConversationId(null);
    setMessages([]);
    setDeletesOn(null);
    setQuestion('');
    setShowError(false);
  }

  const talkToPerson = () =>
    router.push(
      conversationId
        ? { pathname: '/assistant/help', params: { conversation: conversationId, count: String(messages.length) } }
        : '/assistant/help',
    );

  const changed = (message: AssistantMessage) =>
    setMessages((current) => current.map((item) => (item.id === message.id ? message : item)));

  const submit = () => {
    if (!question.trim()) {
      setShowError(true);
      return;
    }
    if (!ask.busy) void ask.run();
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const earlier = home.conversations.filter((item) => item.id !== conversationId);

  const footer = home.available ? (
    <View style={styles.footer}>
      <View style={styles.inputRow}>
        <View style={[styles.input, showError && !question.trim() && styles.inputError]}>
          <BareTextInput
            value={question}
            onChangeText={setQuestion}
            label={t('m.assistant.questionLabel')}
            placeholder={t('m.assistant.typeHere')}
            placeholderTextColor={colors.textMuted}
            maxLength={QUESTION_MAX}
            multiline
            onSubmitEditing={submit}
            style={[styles.inputText, { fontFamily: fontFamilyFor(appLanguage, 400) }]}
          />
        </View>
        <Pressable
          onPress={submit}
          disabled={ask.busy}
          accessibilityRole="button"
          accessibilityLabel={ask.busy ? t('m.assistant.preparing') : t('m.assistant.ask')}
          style={({ pressed }) => [styles.send, pressed && styles.pressed]}>
          <Ionicons name={ask.busy ? 'hourglass-outline' : 'send-outline'} size={px(22)} color={colors.onPrimary} />
        </Pressable>
      </View>
      <VoiceInput language={language} onTranscript={(spoken) => setQuestion((current) => appendTranscript(current, spoken).slice(0, QUESTION_MAX))} />
      {showError && !question.trim() ? (
        <Label size={13} weight={500} color={colors.error}>
          {t('m.assistant.questionRequired')}
        </Label>
      ) : null}
      {ask.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, ask.error, 'assistant')}
        </Label>
      ) : null}
    </View>
  ) : undefined;

  return (
    <StepScreen
      title={t('m.assistant.title')}
      subtitle={t('m.assistant.subtitle')}
      steps={0}
      current={0}
      panelTop={58}
      gap={20}
      onBack={back}
      action={conversationId ? <HeaderTile icon="close" label={t('m.assistant.newConversation')} onPress={startNew} /> : undefined}
      footer={footer}>
      <Panel tone="grey" icon="sparkles-outline">{`${t('m.assistant.aiWarningTitle')} ${t('m.assistant.aiWarningBody')}`}</Panel>
      {!home.available ? (
        <Panel tone="info">{`${t('m.assistant.unavailableTitle')}\n${t(`m.assistant.unavailable_${home.reason ?? 'provider_not_configured'}`)}`}</Panel>
      ) : (
        <Segmented
          label={t('m.assistant.answerIn')}
          selected={language}
          onSelect={setLanguage}
          options={[
            { key: 'ta', label: t('m.assistant.languageTa') },
            { key: 'en', label: t('m.assistant.languageEn') },
          ]}
        />
      )}
      {deleted ? (
        <Label size={13} color={colors.success}>
          {t('m.assistant.deleted')}
        </Label>
      ) : null}
      {open.error ? <Panel tone="amber">{errorMessage(t, open.error, 'assistant')}</Panel> : null}

      {open.busy ? (
        <Label size={14} color={colors.textMuted}>
          {t('m.common.loading')}
        </Label>
      ) : null}
      {!open.busy && messages.length === 0 && home.available ? (
        <Label size={14} color={colors.textMuted}>
          {t('m.assistant.emptyChat')}
        </Label>
      ) : null}
      {!open.busy
        ? exchanges(messages).map(({ question: asked, answer }) => (
            <View key={asked.id} style={styles.exchange}>
              <QuestionBubble message={asked} />
              {answer ? <AnswerCard message={answer} language={language} onChanged={changed} onTalkToPerson={talkToPerson} /> : null}
            </View>
          ))
        : null}

      {conversationId ? (
        <View style={styles.actions}>
          <TextAction label={t('m.assistant.deleteConversation')} onPress={() => (remove.busy ? undefined : void remove.run())} />
          {remove.error ? (
            <Label size={13} weight={500} color={colors.error}>
              {errorMessage(t, remove.error, 'assistant')}
            </Label>
          ) : null}
          {deletesOn ? (
            <Label size={12} color={colors.textMuted}>
              {t('m.assistant.deletesOn', { date: formatDate(deletesOn, appLanguage) })}
            </Label>
          ) : null}
        </View>
      ) : null}

      <SettingsCard
        rows={[
          {
            title: t('m.assistant.talkToPerson'),
            detail: home.openHandovers > 0 ? `${t('m.assistant.myRequests')}: ${home.openHandovers} · ${t('m.assistant.state_open')}` : t('m.assistant.helpIntro'),
            icon: 'people-outline',
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: talkToPerson,
          },
        ]}
      />
      {home.available || earlier.length > 0 ? (
        <>
          <SectionTitle>{t('m.assistant.earlier')}</SectionTitle>
          <Label size={12} color={colors.textMuted}>
            {t('m.assistant.earlierHint', { days: home.retentionDays })}
          </Label>
          {earlier.length === 0 ? (
            <Label size={14} color={colors.textMuted}>
              {t('m.assistant.noEarlier')}
            </Label>
          ) : (
            <SettingsCard
              rows={earlier.map((item) => ({
                title: item.preview,
                detail: `${t('m.assistant.messageCount', { count: item.messages })} · ${formatDateTime(item.lastMessageAt, appLanguage)}`,
                icon: 'chatbubble-outline' as const,
                onPress: () => void open.run(item.id),
              }))}
            />
          )}
        </>
      ) : null}
      {home.available ? (
        <Label size={12} color={colors.textMuted}>
          {t('m.assistant.privacyNote', { days: home.retentionDays })}
        </Label>
      ) : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  exchange: { gap: 20 },
  actions: { gap: 6, alignItems: 'flex-start' },
  footer: { gap: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  input: { flex: 1, minHeight: 50, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  inputError: { borderColor: colors.primary },
  inputText: { fontSize: 16, color: colors.text, paddingVertical: 8 },
  send: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
});
