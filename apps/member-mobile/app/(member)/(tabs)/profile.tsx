import Ionicons from '@expo/vector-icons/Ionicons';
import type { ProfileView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, px, useApiQuery, useLanguage, useReloadOnFocus } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { ZigzagEdge } from '@/components/ZigzagEdge';
import { Card, Divider, Label, Pill } from '@/features/identity/parts';
import { useRenewalOpen } from '@/features/renewal/useRenewalOpen';
import { StaffRoleTags } from '@/features/staff/StaffRoleTags';
import { useMyStaffRoles } from '@/features/staff/useMyStaffRoles';
import { api } from '@/lib/api';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Row = { icon: IconName; title: string; detail?: string; href: Href };

/** "RS" from "Rasa Selvam": the avatar's two initials. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** P01's card rows: a 39 × 38 green tile, a 15 px medium title over a grey line, and a chevron. */
function RowList({ rows }: { rows: Row[] }) {
  return (
    <Card style={styles.list}>
      {rows.map((row, index) => (
        <Fragment key={row.title}>
          {index > 0 ? <Divider /> : null}
          <Pressable onPress={() => router.push(row.href)} accessibilityRole="link" accessibilityLabel={row.title} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.tile} accessible={false}>
              <Ionicons name={row.icon} size={px(20)} color={colors.successText} />
            </View>
            <View style={styles.flex}>
              <Label size={15} weight={500} color={identityColors.black}>
                {row.title}
              </Label>
              {row.detail ? (
                <Label size={13} color={colors.textMuted}>
                  {row.detail}
                </Label>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={px(20)} color={colors.textMuted} accessible={false} />
          </Pressable>
        </Fragment>
      ))}
    </Card>
  );
}

/**
 * P01 My profile: the red header with the member's initials, name, code and area and their verified
 * state, then two cards of links to everything personal. Identity and membership stay separate.
 */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const profile = useApiQuery(() => api().getProfile());
  useReloadOnFocus(profile.reload);
  const roles = useMyStaffRoles();
  const staff = roles.assignments.length > 0;
  const renewalOpen = useRenewalOpen();

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={profile.loading && profile.data !== undefined} onRefresh={profile.reload} tintColor={colors.primary} />}>
        <QueryView query={profile}>
          {(data) => {
            const first: Row[] = [
              {
                icon: 'shield-checkmark-outline',
                title: t('m.profile.verificationDetails'),
                detail: data.verifiedAt ? t('m.profile.verifiedOn', { date: formatDate(data.verifiedAt, language) }) : t(`m.verify.status_${data.identityState}`),
                href: '/verify/details' as Href,
              },
              { icon: 'receipt-outline', title: t('m.profile.myActivity'), detail: t('m.profile.activityHint'), href: '/profile/activity' },
              { icon: 'home-outline', title: t('m.household.title'), detail: t('m.profile.householdHint'), href: '/household' },
            ];
            if (renewalOpen) {
              first.push({
                icon: 'ribbon-outline',
                title: t('m.profile.certificatesRenewal'),
                detail: data.verificationValidUntil ? t('m.profile.validTo', { date: formatDate(data.verificationValidUntil, language) }) : undefined,
                href: '/renewal/certificates' as Href,
              });
            }
            const second: Row[] = [
              { icon: 'settings-outline', title: t('m.profile.accountSettings'), detail: t('m.profile.accountSettingsHint'), href: '/profile/settings' },
              { icon: 'lock-closed-outline', title: t('m.profile.privacyAccount'), href: '/profile/privacy' },
              { icon: 'help-circle-outline', title: t('m.profile.helpSupport'), href: '/support' as Href },
            ];
            // OD-26: one app for members and staff; the Staff section for anyone the team assigned a role.
            if (staff) second.push({ icon: 'briefcase-outline', title: t('m.profile.staffSection'), href: '/staff' as Href });
            return (
              <>
                <Hero data={data} />
                <View style={styles.body}>
                  {staff ? (
                    <View style={styles.roles}>
                      <StaffRoleTags roles={roles} />
                    </View>
                  ) : null}
                  <RowList rows={first} />
                  <RowList rows={second} />
                </View>
              </>
            );
          }}
        </QueryView>
      </ScrollView>
    </View>
  );
}

/** P01's red header: the 80 px amber avatar with a gold ring, the white name, code and area, the pill and edit tile. */
function Hero({ data }: { data: ProfileView }) {
  const { t } = useTranslation();
  const name = data.displayName ?? data.legalName;
  const area = data.gnName ?? data.dsName ?? data.districtName;
  const verified = data.identityState === 'verified' && data.membershipState === 'active';
  return (
    <>
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={styles.heroRow}>
          <View style={styles.avatar} accessible={false}>
            <Label size={24} weight={600} color={identityColors.amberText}>
              {initials(name)}
            </Label>
          </View>
          <View style={styles.flex}>
            <Label size={20} weight={700} color={colors.onPrimary} header>
              {name}
            </Label>
            <Label size={13} weight={600} color={colors.onPrimary}>
              {[data.memberCode, area].filter(Boolean).join(' · ')}
            </Label>
            <View style={styles.pill}>
              {verified ? (
                <Pill tone="green" tick label={t('m.card.verifiedMember')} />
              ) : (
                <Pill tone="amber" label={`${t('m.profile.membership')}: ${t(`m.home.membership_${data.membershipState}`)}`} />
              )}
            </View>
          </View>
          <Pressable onPress={() => router.push('/profile/edit')} accessibilityRole="button" accessibilityLabel={t('m.profile.editProfile')} hitSlop={4} style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
            <Ionicons name="pencil-outline" size={px(20)} color={colors.onPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>
      <ZigzagEdge />
    </>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  hero: { backgroundColor: colors.primary, paddingHorizontal: 30, paddingTop: 20, paddingBottom: 22 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: identityColors.progressGold,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { marginTop: 6 },
  edit: { width: 45, height: 45, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.heroButton, alignSelf: 'flex-start' },
  body: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 70, gap: 16 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { paddingHorizontal: 10, paddingVertical: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 50 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successBackground },
});
