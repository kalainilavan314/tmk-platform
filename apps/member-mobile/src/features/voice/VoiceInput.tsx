import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '@my-people/mobile-ui';

import { Card, Label, Panel, TextAction } from '@/features/identity/parts';

import { useVoiceInput } from './useVoiceInput';
import type { VoiceLanguage, VoiceProblem } from './voiceTypes';

const PROBLEM_WORDS: Readonly<Record<VoiceProblem, string>> = {
  no_recognizer: 'm.voice.unavailable_no_recognizer',
  not_on_device: 'm.voice.unavailable_not_on_device',
  language: 'm.voice.unavailable_language',
  permission: 'm.voice.unavailable_permission',
  no_speech: 'm.voice.noSpeech',
  failed: 'm.voice.failed',
};

/**
 * "Speak instead" beside a text box (M43, FR-AIA-006): the words heard are added to the box, where the
 * member checks and corrects them before sending. Typing always works without it (BR-144).
 */
export function VoiceInput({ language, onTranscript }: { language: VoiceLanguage; onTranscript: (text: string) => void }) {
  const { t } = useTranslation();
  const [added, setAdded] = useState(false);
  const [download, setDownload] = useState<'started' | 'failed' | null>(null);
  const voice = useVoiceInput(language, (text) => {
    if (!text.trim()) return;
    onTranscript(text);
    setAdded(true);
  });

  const begin = () => {
    setAdded(false);
    setDownload(null);
    void voice.start();
  };

  return (
    <View style={styles.box}>
      {voice.listening ? (
        <Card style={styles.heardCard}>
          <View style={styles.listeningRow}>
            <View style={styles.dot} accessible={false} />
            <Label size={13} weight={700} color={colors.primary} style={styles.flex}>
              {t('m.voice.listening')}
            </Label>
            <TextAction label={t('m.voice.stop')} size={13} onPress={voice.stop} />
          </View>
          <Label size={13} weight={700} color={colors.primary}>
            {t('m.voice.textSoFar')}
          </Label>
          <Label size={15}>{voice.interim || '…'}</Label>
        </Card>
      ) : (
        <Pressable
          onPress={begin}
          accessibilityRole="button"
          accessibilityLabel={t('m.voice.speak')}
          accessibilityHint={t('m.voice.speakHint')}
          style={({ pressed }) => [styles.speakRow, pressed && styles.pressed]}>
          <View style={styles.mic} accessible={false}>
            <Ionicons name="mic-outline" size={px(22)} color={colors.onPrimary} />
          </View>
          <Label size={15} weight={700} color={colors.primary}>
            {t('m.voice.speak')}
          </Label>
        </Pressable>
      )}
      {added && !voice.listening ? (
        <Label size={13} weight={600} color={colors.success}>
          {t('m.voice.added')}
        </Label>
      ) : null}
      {voice.problem ? <Panel tone="amber">{`${t(PROBLEM_WORDS[voice.problem])} ${t('m.voice.typingAlways')}`}</Panel> : null}
      {voice.problem === 'language' && voice.downloadable && download === null ? (
        <TextAction label={t('m.voice.download')} size={13} onPress={() => void voice.download().then(setDownload)} />
      ) : null}
      {download ? (
        <Label size={13} color={download === 'started' ? colors.textMuted : colors.error}>
          {t(download === 'started' ? 'm.voice.downloadStarted' : 'm.voice.downloadFailed')}
        </Label>
      ) : null}
      <Label size={13} color={colors.textMuted}>
        {t('m.voice.privacy')}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  box: { gap: 8 },
  flex: { flex: 1 },
  speakRow: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'flex-start' },
  mic: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.actionGold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  heardCard: { paddingHorizontal: 18, paddingVertical: 14, gap: 8 },
  listeningRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  pressed: { opacity: 0.8 },
});
