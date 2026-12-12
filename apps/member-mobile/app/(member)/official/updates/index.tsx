import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { OfficialStatementCard } from '@/features/official/OfficialStatementCard';
import { api } from '@/lib/api';

type Filter = 'all' | 'corrected' | 'withdrawn';

/**
 * M47 Official updates: statements signed by TMK's approved publishers, latest first. The
 * "Official statement" label and publication time appear only on content whose signature verifies
 * (BR-148, FR-AUT-003); withdrawn statements stay listed and say so.
 */
export default function OfficialUpdatesScreen() {
  const { t } = useTranslation();
  const statements = useApiQuery(() => api().listOfficialStatements());
  useReloadOnFocus(statements.reload);
  const [filter, setFilter] = useState<Filter>('all');
  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: t('m.official.all') },
    { key: 'corrected', label: t('m.official.correctionsFilter') },
    { key: 'withdrawn', label: t('m.official.withdrawnLabel') },
  ];
  return (
    <StepScreen
      title={t('m.official.updatesTitle')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      action={<HeaderTile icon="shield-checkmark-outline" label={t('m.official.checkTitle')} onPress={() => router.push('/official')} />}
      onRefresh={statements.reload}
      refreshing={statements.loading && statements.data !== undefined}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.official.updatesTitle')}>
        {filters.map((item) => (
          <FilterChip key={item.key} label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        ))}
      </View>
      <FeatureQueryView feature="official.updates" query={statements}>
        {(items) => {
          const shown = items.filter((item) =>
            filter === 'corrected' ? item.revisionCount > 1 : filter === 'withdrawn' ? item.state === 'withdrawn' : true,
          );
          return shown.length === 0 ? (
            <Label size={13} color={colors.textMuted}>
              {t('m.official.updatesNone')}
            </Label>
          ) : (
            <>
              {shown.map((statement) => (
                <OfficialStatementCard key={statement.id} statement={statement} />
              ))}
            </>
          );
        }}
      </FeatureQueryView>
      <Label size={13} color={colors.textMuted}>
        {t('m.official.updatesIntro')}
      </Label>
    </StepScreen>
  );
}

const styles = figmaStyles({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } });
