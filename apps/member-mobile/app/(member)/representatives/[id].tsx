import type { RepresentativeDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Panel, Pill, RedButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard, type SettingRowProps } from '@/features/profile/parts';
import { InitialsMark } from '@/features/representatives/RepresentativeCard';
import { api } from '@/lib/api';

/**
 * M41 profile: the role, the District, DS or GN covered, office hours, the contact routes the person
 * approved (BR-143) and a way to book a free time (M42). With no times published, "No appointments
 * available" and the office hours show instead (FR-APT-002).
 */
export default function RepresentativeScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const representative = useApiQuery(() => api().getRepresentative(id), [id]);
  useReloadOnFocus(representative.reload);
  const data = representative.data;
  return (
    <StepScreen
      title={t('m.representatives.profileTitle')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/representatives'))}
      footer={
        data && data.slots.length > 0 ? (
          <RedButton
            label={t('m.representatives.bookTitle')}
            onPress={() => router.push({ pathname: '/representatives/book', params: { representativeId: data.id } })}
          />
        ) : undefined
      }
      onRefresh={representative.reload}
      refreshing={representative.loading && data !== undefined}>
      <FeatureQueryView feature="representatives" query={representative}>
        {(found) => <Profile representative={found} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function Profile({ representative }: { representative: RepresentativeDetail }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const area = useAreaName(representative.areaKey) ?? representative.areaKey;
  const contacts = representative.contacts;
  const name = localized(representative.displayNameEn, representative.displayNameTa);
  const address = contacts.officeAddressEn ? localized(contacts.officeAddressEn, contacts.officeAddressTa ?? '') : null;
  const facts: [string, string][] = [
    [t('m.representatives.covers'), area],
    [t('m.representatives.officeHours'), localized(representative.officeHoursEn, representative.officeHoursTa)],
    ...(address ? [[t('m.representatives.office'), address] as [string, string]] : []),
  ];
  const contactRows: SettingRowProps[] = [
    ...(contacts.phone
      ? [
          {
            title: t('m.representatives.call', { phone: contacts.phone }),
            icon: 'call-outline' as const,
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: () => void Linking.openURL(`tel:${contacts.phone}`),
          },
        ]
      : []),
    ...(contacts.email
      ? [
          {
            title: t('m.representatives.email', { email: contacts.email }),
            icon: 'mail-outline' as const,
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: () => void Linking.openURL(`mailto:${contacts.email}`),
          },
        ]
      : []),
  ];

  return (
    <>
      <View style={styles.head}>
        <InitialsMark name={name} large />
        <View style={styles.flex}>
          <Label size={22} weight={700} header>
            {name}
          </Label>
          <Label size={15} color={colors.textSecondary}>
            {localized(representative.roleEn, representative.roleTa)}
          </Label>
          {representative.coversMyArea ? (
            <View style={styles.pill}>
              <Pill tone="green" tick label={t('m.representatives.coversYou')} />
            </View>
          ) : null}
        </View>
      </View>

      <Card style={styles.facts}>
        {facts.map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.fact}>
              <Label size={13} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={15} weight={600}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </Card>

      <SectionTitle>{t('m.representatives.contact')}</SectionTitle>
      {contactRows.length > 0 ? (
        <SettingsCard rows={contactRows} />
      ) : (
        <Label size={13} color={colors.textMuted}>
          {t('m.representatives.noContacts')}
        </Label>
      )}

      {representative.slots.length === 0 ? (
        <Panel tone="info">{`${t('m.representatives.noSlots')}. ${t('m.representatives.noSlotsBody')}`}</Panel>
      ) : (
        <Label size={13} color={colors.textMuted}>
          {t('m.representatives.bookIntro')}
        </Label>
      )}
    </>
  );
}

const styles = figmaStyles({
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  flex: { flex: 1 },
  pill: { flexDirection: 'row', marginTop: 4 },
  facts: { paddingHorizontal: 12, paddingVertical: 4 },
  fact: { gap: 2, paddingVertical: 10 },
});
