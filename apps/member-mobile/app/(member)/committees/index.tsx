import type { CommitteeCard as Card, CommitteeWingType } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { CommitteeCard } from '@/features/committees/CommitteeCard';
import { WING_TYPES } from '@/features/committees/labels';
import { Label, PlainButton } from '@/features/identity/parts';
import { FigmaSelect, Segmented, SectionTitle, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';

type Tab = 'mine' | 'discover';

/**
 * M31 Committees and wings: Mine (the committees the member belongs to, then requests still waiting)
 * and Discover (the approved committees for their area, filtered by wing), each opening its space or
 * its application (FR-COM-001, 002). Coordinators and secretaries also see their tools here.
 * Figma's "2 new" and next-meeting lines are not built: the list does not carry them.
 */
export default function CommitteesScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [tab, setTab] = useState<Tab>('mine');
  const [wing, setWing] = useState<CommitteeWingType | 'all'>('all');
  const committees = useApiQuery(() => api().listCommittees(wing === 'all' ? undefined : wing), [wing]);
  // The coordinator tools appear only for someone who coordinates or is secretary somewhere.
  const coordinating = useApiQuery(() => api().listCoordinatedCommittees().catch(() => []), []);
  useReloadOnFocus(committees.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  return (
    <StepScreen
      title={t('m.committees.listTitle')}
      steps={0}
      current={0}
      panelTop={57}
      gap={18}
      onBack={back}
      onRefresh={() => {
        committees.reload();
        coordinating.reload();
      }}
      refreshing={committees.loading && committees.data !== undefined}
      footer={tab === 'mine' ? <PlainButton label={t('m.committees.requestToJoin')} onPress={() => setTab('discover')} /> : undefined}>
      <Segmented
        label={t('m.committees.listTitle')}
        selected={tab}
        onSelect={setTab}
        options={[
          { key: 'mine', label: t('m.committees.mineTab') },
          { key: 'discover', label: t('m.committees.discover') },
        ]}
      />
      {tab === 'mine' && coordinating.data && coordinating.data.length > 0 ? (
        <SettingsCard
          rows={coordinating.data.map((entry) => ({
            title: t('m.committees.toolsFor', { name: localized(entry.committee.nameEn, entry.committee.nameTa) }),
            detail: t('m.committees.waitingCount', { count: entry.waiting }),
            icon: 'clipboard-outline' as const,
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: () => router.push({ pathname: '/committees/[id]/coordinate', params: { id: entry.committee.id } }),
          }))}
        />
      ) : null}
      {tab === 'discover' ? (
        <FigmaSelect
          label={t('m.committees.filterWing')}
          selected={wing}
          onSelect={setWing}
          options={[{ key: 'all' as const, label: t('m.committees.all') }, ...WING_TYPES.map((key) => ({ key, label: t(`m.committees.wing_${key}`) }))]}
        />
      ) : null}
      <FeatureQueryView feature="committees" query={committees}>
        {(items) => (tab === 'mine' ? <Mine items={items} /> : <Discover items={items} />)}
      </FeatureQueryView>
    </StepScreen>
  );
}

function Mine({ items }: { items: Card[] }) {
  const { t } = useTranslation();
  const joined = items.filter((item) => item.kind === 'committee' && item.myMembership?.state === 'approved');
  const waiting = items.filter((item) => item.kind === 'committee' && item.myMembership?.state === 'applied');
  return (
    <>
      {joined.length === 0 ? (
        <Label size={14} color={colors.textMuted}>
          {t('m.committees.noneMine')}
        </Label>
      ) : (
        joined.map((item) => <CommitteeCard key={item.id} committee={item} />)
      )}
      {waiting.length > 0 ? (
        <>
          <SectionTitle>{t('m.committees.pending')}</SectionTitle>
          {waiting.map((item) => (
            <CommitteeCard key={item.id} committee={item} />
          ))}
        </>
      ) : null}
    </>
  );
}

function Discover({ items }: { items: Card[] }) {
  const { t } = useTranslation();
  const open = items.filter(
    (item) => item.kind === 'committee' && item.state === 'active' && !['applied', 'approved'].includes(item.myMembership?.state ?? ''),
  );
  if (open.length === 0) {
    return (
      <Label size={14} color={colors.textMuted}>
        {t('m.committees.none')}
      </Label>
    );
  }
  return (
    <>
      {open.map((item) => (
        <CommitteeCard key={item.id} committee={item} />
      ))}
    </>
  );
}
