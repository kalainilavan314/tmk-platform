import type { MySupportRequestSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, monoFontFamily, useApiQuery, useLanguage, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Pill } from '@/features/identity/parts';
import { CASE_PILL } from '@/features/support/labels';
import { api } from '@/lib/api';

/**
 * My cases, opened from M11: each support request with its reference, kind of help and where it stands.
 * A case opens as M13, where a decision can be appealed (M14). The list shows nothing about the person.
 */
export default function SupportCasesScreen() {
  const { t } = useTranslation();
  const home = useApiQuery(() => api().getSupportHome());
  useReloadOnFocus(home.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/support'));
  return (
    <StepScreen
      title={t('m.support.myCases')}
      subtitle={t('m.support.confidential')}
      steps={0}
      current={0}
      panelTop={40}
      gap={16}
      onBack={back}
      onRefresh={home.reload}
      refreshing={home.loading && home.data !== undefined}>
      <FeatureQueryView feature="support" query={home}>
        {(data) =>
          data.requests.length === 0 ? (
            <Label size={15} color={colors.textMuted}>
              {t('m.support.noRequests')}
            </Label>
          ) : (
            <Card style={styles.card}>
              {data.requests.map((request, index) => (
                <Fragment key={request.id}>
                  {index > 0 ? <Divider /> : null}
                  <CaseRow request={request} />
                </Fragment>
              ))}
            </Card>
          )
        }
      </FeatureQueryView>
      <Label size={13} color={colors.textMuted}>
        {t('m.support.private')}
      </Label>
    </StepScreen>
  );
}

function CaseRow({ request }: { request: MySupportRequestSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const state = t(`m.support.state_${request.state}`);
  const category = t(`m.support.category_${request.category}`);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/support/[id]', params: { id: request.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${request.caseRef}. ${category}. ${state}`}
      accessibilityHint={t('m.support.opensRequest')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {category}
        </Label>
        <Label size={13} color={colors.textMuted} style={styles.mono}>
          {request.caseRef}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {t('m.support.updatedOn', { date: formatDate(request.updatedAt, language) })}
        </Label>
      </View>
      <Pill tone={CASE_PILL[request.state]} label={state} />
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.75 },
  card: { paddingHorizontal: 10, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, paddingVertical: 8 },
  mono: { fontFamily: monoFontFamily },
});
