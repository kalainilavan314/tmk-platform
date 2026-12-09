import Ionicons from '@expo/vector-icons/Ionicons';
import type { SurveyDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, formatDayMonth, formatSentAt, Notice, useApiQuery, useLanguage, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { Label, PlainButton } from '@/features/identity/parts';
import { api } from '@/lib/api';

/**
 * H21 Survey submitted, exactly as Figma draws it: the tick, "Thank you", which survey was received,
 * the gold survey receipt from the server, and what happens next (the survey closes, area results are
 * combined with no single answer shown, the summary appears in My area updates). Back to community,
 * or View in My activity, where the receipt is kept too.
 */
export default function SurveyDoneScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const survey = useApiQuery(() => api().getSurvey(id), [id]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.column}>
          <FeatureQueryView feature="surveys" query={survey}>
            {(data) => (data.receipt ? <Done survey={data} /> : <Notice tone="warning">{t('m.surveys.noReceipt')}</Notice>)}
          </FeatureQueryView>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('m.surveys.backToCommunity')} onPress={() => router.replace('/hub')} />
        <PlainButton label={t('m.surveys.viewInActivity')} color={identityColors.black} onPage onPress={() => router.push('/profile/activity')} />
      </View>
    </SafeAreaView>
  );
}

function Done({ survey }: { survey: SurveyDetail }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const receipt = survey.receipt;
  if (!receipt) return null;
  const steps = [
    { title: t('m.surveys.stepCloses'), detail: survey.closesAt ? formatDayMonth(survey.closesAt, language) : t('m.surveys.stepClosesOpen') },
    { title: t('m.surveys.stepCombined'), detail: t('m.surveys.stepCombinedNote') },
    { title: t('m.surveys.stepShared'), detail: t('m.surveys.stepSharedNote') },
  ];

  return (
    <>
      <View style={styles.top}>
        <View style={styles.mark} accessible={false}>
          <Ionicons name="checkmark" size={px(44)} color={identityColors.black} />
        </View>
        <Label size={30} weight={700} color={identityColors.black} align="center" header>
          {t('m.surveys.thankYou')}
        </Label>
        <Label size={15} color={colors.textMuted} align="center">
          {t('m.surveys.answersReceived', { title: localized(survey.titleEn, survey.titleTa) })}
        </Label>
      </View>

      <View style={styles.receipt} accessible accessibilityLabel={`${t('m.surveys.surveyReceipt')} ${receipt.receiptRef}`}>
        <Label size={11} weight={500} color={colors.textMuted} align="center">
          {t('m.surveys.surveyReceipt')}
        </Label>
        <Label size={18} weight={600} color={colors.text} align="center">
          {receipt.receiptRef}
        </Label>
        <Label size={11} weight={500} color={colors.textMuted} align="center">
          {formatSentAt(receipt.updatedAt, language)}
        </Label>
      </View>

      <View style={styles.timeline} accessibilityRole="list">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <View key={step.title} style={styles.step} accessible accessibilityLabel={`${step.title}. ${step.detail}`}>
              <View style={styles.rail}>
                <View style={[styles.dot, index === 0 ? styles.dotNow : styles.dotLater]} />
                {last ? null : <View style={styles.line} />}
              </View>
              <View style={[styles.stepText, !last && styles.stepSpaced]}>
                <Label size={15} weight={700} color={colors.text}>
                  {step.title}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {step.detail}
                </Label>
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}

const DOT = 22;

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, paddingTop: 123, paddingBottom: 24, paddingHorizontal: 29 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 17 },
  // Figma 101:567: the 91 px mark, "Thank you" 20 under it, the line 20 under that, the receipt 26 down.
  top: { alignItems: 'center', gap: 20, marginBottom: 9 },
  mark: {
    width: 91,
    height: 89,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receipt: {
    minHeight: 101,
    gap: 6,
    justifyContent: 'center',
    padding: 11,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
  },
  // Figma 101:588: steps 24 apart on a grey rail, the first with the red ring.
  timeline: { padding: 10, borderRadius: 15, backgroundColor: colors.card },
  step: { flexDirection: 'row', gap: 9 },
  rail: { width: 26, alignItems: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.card },
  dotNow: { borderWidth: 4, borderColor: colors.primary },
  dotLater: { borderWidth: 1, borderColor: colors.border },
  line: { flex: 1, width: 2, backgroundColor: colors.border },
  stepText: { flex: 1 },
  stepSpaced: { paddingBottom: 24 },
  footer: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 14, paddingHorizontal: 29, paddingBottom: 18 },
});
