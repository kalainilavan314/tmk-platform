import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel } from '@/features/identity/parts';
import { SettingsCard } from '@/features/profile/parts';
import { RepresentativeCard, RepresentativeList } from '@/features/representatives/RepresentativeCard';
import { api } from '@/lib/api';

type Filter = 'mine' | 'all';

/**
 * M41 Meet your representative: the people responsible for each District, DS and GN division, with
 * their office hours and published appointment times. Those covering the member's own area come
 * first (FR-APT-001). Only contact routes the person approved are ever shown (FR-APT-007).
 */
export default function RepresentativesScreen() {
  const { t } = useTranslation();
  const representatives = useApiQuery(() => api().listRepresentatives());
  useReloadOnFocus(representatives.reload);
  const [filter, setFilter] = useState<Filter>('mine');

  return (
    <StepScreen
      title={t('m.representatives.listTitle')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onRefresh={representatives.reload}
      refreshing={representatives.loading && representatives.data !== undefined}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.representatives.listTitle')}>
        <FilterChip label={t('m.representatives.myArea')} selected={filter === 'mine'} onPress={() => setFilter('mine')} />
        <FilterChip label={t('m.representatives.all')} selected={filter === 'all'} onPress={() => setFilter('all')} />
      </View>

      <FeatureQueryView feature="representatives" query={representatives}>
        {(items) => {
          // Those covering the member's area come first in both views (FR-APT-001).
          const ordered = [...items.filter((item) => item.coversMyArea), ...items.filter((item) => !item.coversMyArea)];
          const shown = filter === 'mine' ? ordered.filter((item) => item.coversMyArea) : ordered;
          if (items.length === 0) {
            return (
              <Label size={13} color={colors.textMuted}>
                {t('m.representatives.none')}
              </Label>
            );
          }
          if (shown.length === 0) return <Panel tone="info">{t('m.representatives.noneForArea')}</Panel>;
          const [first, ...rest] = shown;
          return (
            <>
              <RepresentativeCard representative={first} />
              {rest.length > 0 ? <RepresentativeList representatives={rest} /> : null}
            </>
          );
        }}
      </FeatureQueryView>

      <SettingsCard
        rows={[
          {
            title: t('m.representatives.myAppointments'),
            detail: t('m.representatives.myAppointmentsHint'),
            icon: 'calendar-outline',
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: () => router.push('/representatives/appointments'),
          },
        ]}
      />
    </StepScreen>
  );
}

const styles = figmaStyles({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } });
