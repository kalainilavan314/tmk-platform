import type { CommitteeSpace } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, useApiAction, useApiQuery, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { RedHeader } from '@/components/RedHeader';
import { Discussion } from '@/features/committees/Discussion';
import { MembershipPanel } from '@/features/committees/MembershipPanel';
import { Announcements, Documents, Meetings } from '@/features/committees/SpaceItems';
import { TaskList } from '@/features/committees/TaskList';
import { Label, RedButton, TextAction } from '@/features/identity/parts';
import { Segmented, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Section = 'news' | 'meetings' | 'tasks' | 'documents' | 'discussion';

/**
 * M32 Committee space: the red header with the name, size and the member's role; Updates, Meetings,
 * Tasks and Files; and "Post to committee", which opens the moderated discussion. For anyone who is
 * not an approved member, what the committee is for and how to apply (FR-COM-002 to 008).
 */
export default function CommitteeSpaceScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const space = useApiQuery(() => api().getCommitteeSpace(id), [id]);
  useReloadOnFocus(space.reload);
  const [section, setSection] = useState<Section>('news');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/committees'));
  const data = space.data;
  const member = data?.myMembership?.state === 'approved' && data.committee.state === 'active';
  const role = member ? data?.myMembership?.role ?? null : null;
  let line: string | undefined;
  if (data) {
    const size = t('m.committees.members', { count: data.committee.members });
    line = role ? `${size} · ${t('m.committees.youAre', { role: t(`m.committees.role_${role}`) })}` : size;
  }

  return (
    <View style={styles.page}>
      <RedHeader title={data ? localized(data.committee.nameEn, data.committee.nameTa) : t('m.committees.title')} subtitle={line} onBack={back} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={space.loading && data !== undefined} onRefresh={space.reload} />}>
        <FeatureQueryView feature="committees" query={space}>
          {(found) => <SpaceView space={found} section={section} onSection={setSection} reload={space.reload} />}
        </FeatureQueryView>
      </ScrollView>
      {member && section !== 'discussion' ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <RedButton label={t('m.committees.postToCommittee')} icon="chatbox-ellipses-outline" onPress={() => setSection('discussion')} />
        </SafeAreaView>
      ) : null}
    </View>
  );
}

function SpaceView({ space, section, onSection, reload }: { space: CommitteeSpace; section: Section; onSection: (section: Section) => void; reload: () => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { committee, myMembership } = space;
  const member = myMembership?.state === 'approved' && committee.state === 'active';
  const role = member ? myMembership?.role ?? null : null;
  const leave = useApiAction(async () => {
    await api().leaveCommittee(committee.id);
    reload();
  });
  const wing = committee.wingNameEn ? localized(committee.wingNameEn, committee.wingNameTa ?? '') : t(`m.committees.wing_${committee.wingType}`);

  if (!member) {
    return (
      <>
        <Label size={13} weight={700} color={colors.primary}>
          {wing}
        </Label>
        <Label size={14} color={colors.textMuted}>
          {localized(committee.purposeEn, committee.purposeTa)}
        </Label>
        <MembershipPanel space={space} onChanged={reload} />
      </>
    );
  }

  return (
    <>
      <Segmented
        label={t('m.committees.sections')}
        selected={section === 'discussion' ? 'news' : section}
        onSelect={onSection}
        options={[
          { key: 'news', label: t('m.committees.tabUpdates') },
          { key: 'meetings', label: t('m.committees.tabMeetings') },
          { key: 'tasks', label: t('m.committees.tabTasks') },
          { key: 'documents', label: t('m.committees.tabFiles') },
        ]}
      />
      {role === 'coordinator' || role === 'secretary' ? (
        <SettingsCard
          rows={[
            {
              title: t('m.committees.openTools'),
              detail: t('m.committees.openToolsHint'),
              icon: 'clipboard-outline',
              tile: { background: identityColors.infoPanel, color: identityColors.infoText },
              onPress: () => router.push({ pathname: '/committees/[id]/coordinate', params: { id: committee.id } }),
            },
          ]}
        />
      ) : null}
      {section === 'news' ? <Announcements items={space.items} /> : null}
      {section === 'meetings' ? <Meetings items={space.items} abroad={committee.wingType === 'diaspora'} /> : null}
      {section === 'tasks' ? <TaskList committeeId={committee.id} items={space.items} onChanged={reload} /> : null}
      {section === 'documents' ? <Documents items={space.items} /> : null}
      {section === 'discussion' ? (
        <>
          <TextAction label={t('m.committees.backToUpdates')} onPress={() => onSection('news')} />
          <Discussion committeeId={committee.id} items={space.items} waiting={space.myWaiting} moderated={role === 'member'} onChanged={reload} />
        </>
      ) : null}
      {leave.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, leave.error, 'committees')}
        </Label>
      ) : null}
      <TextAction
        label={t('m.committees.leave')}
        onPress={async () => {
          if (leave.busy) return;
          const sure = await confirmAction({
            title: t('m.committees.leave'),
            message: t('m.committees.leaveConfirm'),
            confirmLabel: t('m.committees.leave'),
            cancelLabel: t('m.common.cancel'),
            destructive: true,
          });
          if (sure) void leave.run();
        }}
      />
    </>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 30, paddingTop: 66, paddingBottom: 40, gap: 18 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 34, paddingBottom: 30, borderTopWidth: 1, borderTopColor: colors.border },
});
