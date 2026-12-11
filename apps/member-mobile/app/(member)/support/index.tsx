import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { RedHeader } from '@/components/RedHeader';
import { Panel } from '@/features/identity/parts';
import { SettingsCard } from '@/features/profile/parts';
import { EmergencyNumbers } from '@/features/support/EmergencyNumbers';
import { api } from '@/lib/api';

/** A request still being handled; decided, closed and withdrawn ones are no longer open. */
const OPEN_STATES = new Set(['screening', 'assessment']);

/**
 * M11 Community Support: the official emergency numbers first, then asking for support, the member's own
 * cases, the welfare guide and complaints or appeals. Open to everyone: help never depends on
 * membership, donations or political support (BR-102).
 */
export default function SupportScreen() {
  const { t } = useTranslation();
  const home = useApiQuery(() => api().getSupportHome());
  useReloadOnFocus(home.reload);
  return (
    <View style={styles.page}>
      <RedHeader title={t('m.support.title')} line={t('m.support.headerLine')} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        <FeatureQueryView feature="support" query={home}>
          {(data) => {
            const open = data.requests.filter((request) => OPEN_STATES.has(request.state)).length;
            return (
              <>
                <EmergencyNumbers contacts={data.emergencyContacts} lead={t('m.support.emergencyLead')} />
                <SettingsCard
                  rows={[
                    {
                      title: t('m.support.requestSupport'),
                      detail: t('m.support.requestSupportHint'),
                      icon: 'hand-left-outline',
                      tile: { background: colors.successBackground, color: colors.successText },
                      onPress: () => router.push('/support/request'),
                    },
                    {
                      title: t('m.support.myCases'),
                      detail: data.requests.length === 0 ? t('m.support.noRequests') : t('m.support.openCases', { count: open }),
                      icon: 'time-outline',
                      tile: { background: identityColors.infoPanel, color: identityColors.infoText },
                      onPress: () => router.push('/support/cases'),
                    },
                    {
                      title: t('m.support.welfareGuide'),
                      icon: 'book-outline',
                      tile: { background: identityColors.amberPanel, color: identityColors.amberText },
                      onPress: () => router.push('/livelihood'),
                    },
                    {
                      title: t('m.support.appealTitle'),
                      icon: 'flag-outline',
                      onPress: () => router.push('/support/cases'),
                    },
                  ]}
                />
                <Panel tone="grey">{`${t('m.support.criteriaNote')} ${t('m.support.neverDepends')}`}</Panel>
              </>
            );
          }}
        </FeatureQueryView>
      </ScrollView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 30, paddingTop: 30, paddingBottom: 40, gap: 22 },
});
