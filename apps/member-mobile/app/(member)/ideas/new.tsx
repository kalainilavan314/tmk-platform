import type { Idea } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors, spacing } from '@my-people/design-tokens/mobile';
import { AppText, Button, Notice, Screen, SurfaceCard, TextField, useApiAction } from '@my-people/mobile-ui';

import { DetailRow } from '@/components/DetailRow';
import { ReceiptCard } from '@/components/ReceiptCard';
import { Label } from '@/features/identity/parts';
import { ModerationNotice } from '@/features/ideas/ModerationNotice';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

// The limits the API enforces (IdeaIn).
const TITLE_MIN = 5;
const TITLE_MAX = 80;
const BENEFIT_MIN = 10;
const BENEFIT_MAX = 1000;
// H13's categories, in the order they are offered (IdeaIn.category).
const CATEGORIES = ['education', 'livelihood', 'environment', 'health', 'roads', 'water', 'other'] as const;
type Category = (typeof CATEGORIES)[number];

/**
 * H13 Share an idea: a short title and the local benefit, a review before sending, then the
 * receipt. A moderator reads it before anyone else sees it (FR-IDEA-002, 003).
 */
export default function NewIdeaScreen() {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [benefit, setBenefit] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [receipt, setReceipt] = useState<Idea | null>(null);
  const submit = useApiAction(async () => {
    setReceipt(await api().submitIdea({ title: title.trim(), benefit: benefit.trim(), category: category ?? 'other' }));
  });

  const titleShort = title.trim().length < TITLE_MIN;
  const titleLong = title.trim().length > TITLE_MAX;
  const benefitShort = benefit.trim().length < BENEFIT_MIN;

  if (receipt) {
    return (
      <Screen edges={['bottom']} maxContentWidth={720}>
        <ReceiptCard
          title={t('m.ideas.receiptTitle')}
          referenceLabel={t('m.ideas.reference')}
          reference={receipt.ideaRef}
          body={t('m.ideas.receiptBody')}>
          <Button
            label={t('m.ideas.viewMyIdeas')}
            icon="list-outline"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/ideas'))}
          />
        </ReceiptCard>
      </Screen>
    );
  }

  const review = () => {
    if (titleShort || titleLong || benefitShort || !category) {
      setShowErrors(true);
      return;
    }
    submit.clearError();
    setReviewing(true);
  };

  return (
    <Screen edges={['bottom']} maxContentWidth={720}>
      {reviewing ? (
        <View style={styles.form}>
          <AppText step="body" tone="secondary">
            {t('m.ideas.reviewIntro')}
          </AppText>
          <SurfaceCard style={styles.card}>
            <DetailRow label={t('m.ideas.categoryLabel')} value={t(`m.ideas.category_${category ?? 'other'}`)} />
            <DetailRow label={t('m.ideas.titleLabel')} value={title.trim()} />
            <DetailRow label={t('m.ideas.benefitLabel')} value={benefit.trim()} />
          </SurfaceCard>
          <ModerationNotice />
          {submit.error ? <Notice tone="error">{errorMessage(t, submit.error, 'ideas')}</Notice> : null}
          <Button label={t('m.ideas.send')} icon="send-outline" busy={submit.busy} onPress={() => void submit.run()} />
          <Button
            label={t('m.ideas.edit')}
            variant="secondary"
            icon="create-outline"
            disabled={submit.busy}
            onPress={() => setReviewing(false)}
          />
        </View>
      ) : (
        <View style={styles.form}>
          <AppText step="body" tone="secondary">
            {t('m.ideas.formIntro')}
          </AppText>
          <SurfaceCard style={styles.card}>
            <View style={styles.categories} accessibilityRole="radiogroup" accessibilityLabel={t('m.ideas.categoryLabel')}>
              <Label size={15} weight={700} color={colors.textSecondary}>
                {t('m.ideas.categoryLabel')}
              </Label>
              <View style={styles.chips}>
                {CATEGORIES.map((key) => {
                  const on = key === category;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setCategory(key)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                      <Label size={15} weight={600} color={on ? colors.onPrimary : identityColors.black}>
                        {t(`m.ideas.category_${key}`)}
                      </Label>
                    </Pressable>
                  );
                })}
              </View>
              {showErrors && !category ? (
                <Label size={13} color={colors.error}>
                  {t('m.ideas.categoryError')}
                </Label>
              ) : null}
            </View>
            <TextField
              label={t('m.ideas.titleLabel')}
              hint={t('m.ideas.titleCount', { count: title.trim().length, max: TITLE_MAX })}
              value={title}
              maxLength={TITLE_MAX}
              onChangeText={setTitle}
              error={
                showErrors && titleShort
                  ? t('m.ideas.titleTooShort', { min: TITLE_MIN })
                  : titleLong
                    ? t('m.ideas.titleTooLong', { max: TITLE_MAX })
                    : null
              }
            />
            <TextField
              label={t('m.ideas.benefitLabel')}
              hint={t('m.ideas.benefitHint', { min: BENEFIT_MIN })}
              value={benefit}
              multiline
              textAlignVertical="top"
              maxLength={BENEFIT_MAX}
              onChangeText={setBenefit}
              error={showErrors && benefitShort ? t('m.ideas.benefitTooShort', { min: BENEFIT_MIN }) : null}
            />
          </SurfaceCard>
          <ModerationNotice />
          <Button label={t('m.ideas.reviewIdea')} icon="arrow-forward" iconAfter onPress={review} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing[4] },
  card: { gap: spacing[3] },
  categories: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { minHeight: 41, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
});
