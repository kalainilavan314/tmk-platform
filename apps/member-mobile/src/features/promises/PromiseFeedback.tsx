import type { PromiseFeedbackItem } from '@my-people/api-client';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiAction, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, Divider, Label, Panel, PlainButton } from '@/features/identity/parts';
import { FigmaField, SectionTitle } from '@/features/profile/parts';
import { errorMessage } from '@/lib/errors';
import { api } from '@/lib/api';

import { FEEDBACK_MAX, FEEDBACK_MIN } from './labels';

/**
 * Published feedback with the responsible office's replies, and the form for Verified and Active
 * members (M19's "Report an error"). Feedback is moderated: the writer's name is never shown and
 * nothing appears before a moderator publishes it.
 */
export function PromiseFeedback({ promiseId, feedback }: { promiseId: string; feedback: PromiseFeedbackItem[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const [body, setBody] = useState('');
  const [showError, setShowError] = useState(false);
  const [sent, setSent] = useState(false);
  const send = useApiAction(async () => {
    await api().givePromiseFeedback(promiseId, body.trim());
    setBody('');
    setShowError(false);
    setSent(true);
  });
  const short = body.trim().length < FEEDBACK_MIN;
  const published = feedback.filter((item) => item.state === 'published');

  return (
    <View style={styles.section}>
      <SectionTitle>{t('m.promises.feedback')}</SectionTitle>
      {published.length > 0 ? (
        <Card style={styles.card}>
          {published.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.item}>
                <Label size={12} color={colors.textMuted}>
                  {formatDate(item.createdAt, language)}
                </Label>
                <Label size={14}>{item.body}</Label>
                {item.replyEn ? (
                  <View style={styles.reply}>
                    <Label size={12} weight={700} color={colors.primary}>
                      {t('m.promises.officeReply')}
                    </Label>
                    <Label size={13}>{localized(item.replyEn, item.replyTa ?? '')}</Label>
                  </View>
                ) : null}
              </View>
            </Fragment>
          ))}
        </Card>
      ) : (
        <Label size={13} color={colors.textMuted}>
          {t('m.promises.noFeedback')}
        </Label>
      )}
      <FigmaField
        label={t('m.promises.reportError')}
        value={body}
        onChangeText={(text) => {
          setSent(false);
          setBody(text);
        }}
        placeholder={t('m.promises.feedbackHint', { min: FEEDBACK_MIN })}
        maxLength={FEEDBACK_MAX}
        multiline
        error={showError && short ? t('m.promises.feedbackTooShort', { min: FEEDBACK_MIN }) : null}
      />
      <Label size={13} color={colors.textMuted}>
        {t('m.promises.feedbackModerated')}
      </Label>
      {sent ? <Panel tone="info">{t('m.promises.feedbackSent')}</Panel> : null}
      {send.error ? <Panel tone="amber">{errorMessage(t, send.error, 'promises')}</Panel> : null}
      <PlainButton
        label={send.busy ? t('m.common.saving') : t('m.promises.sendFeedback')}
        onPress={() => {
          if (send.busy) return;
          if (short) {
            setShowError(true);
            return;
          }
          void send.run();
        }}
      />
    </View>
  );
}

const styles = figmaStyles({
  section: { gap: 12 },
  card: { paddingHorizontal: 12, paddingVertical: 8 },
  item: { gap: 4, paddingVertical: 6 },
  reply: { gap: 2, marginTop: 4, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: colors.border },
});
