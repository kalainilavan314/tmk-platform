import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction } from '@my-people/mobile-ui';

import { Label, RedButton } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { errorMessage } from '@/lib/errors';
import { api } from '@/lib/api';

import { QUESTION_MAX, QUESTION_MIN } from './labels';

/**
 * M22's foot: "Your question" and Send question. Others see a question only after a moderator approves
 * it (FR-THL-004); the screen shows "Your question is with a moderator" meanwhile.
 */
export function AskQuestion({ townHallId, onAsked }: { townHallId: string; onAsked: () => void }) {
  const { t } = useTranslation();
  const [body, setBody] = useState('');
  const [showError, setShowError] = useState(false);
  const ask = useApiAction(async () => {
    await api().askTownHallQuestion(townHallId, body.trim());
    setBody('');
    setShowError(false);
    onAsked();
  });
  const short = body.trim().length < QUESTION_MIN;
  return (
    <View style={styles.form}>
      <FigmaField
        label={t('m.townHalls.questionLabel')}
        value={body}
        onChangeText={setBody}
        placeholder={t('m.townHalls.keepItRespectful')}
        maxLength={QUESTION_MAX}
        error={showError && short ? t('m.townHalls.questionTooShort', { min: QUESTION_MIN }) : null}
      />
      {ask.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, ask.error, 'townHalls')}
        </Label>
      ) : null}
      <RedButton
        label={t('m.townHalls.sendQuestion')}
        icon="send-outline"
        busy={ask.busy}
        busyLabel={t('m.common.saving')}
        onPress={() => {
          if (short) {
            setShowError(true);
            return;
          }
          void ask.run();
        }}
      />
    </View>
  );
}

const styles = figmaStyles({ form: { gap: 12 } });
