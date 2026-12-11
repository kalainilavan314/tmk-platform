import type { MyRosterShift } from '@my-people/api-client';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { ShiftCard } from '@/features/volunteer/ElectionDuties';
import { api } from '@/lib/api';

/** Shifts still to come or under way, soonest first; the first is M30's "Next shift". */
function upcoming(items: MyRosterShift[]): MyRosterShift[] {
  return items
    .filter((item) => (item.state === 'offered' || item.state === 'accepted') && item.checkedOutAt === null)
    .sort((a, b) => a.shift.startsAt.localeCompare(b.shift.startsAt));
}

/**
 * M30 My duty roster: the volunteer's election shifts, the next one first with the red edge, the
 * election-law reminder, and the shifts already done or declined. Figma's "code of conduct" tick and
 * shift lead are not built: the roster records neither; the tick here is "I am at the site", which
 * the check-in records (never a location).
 */
export default function DutyRosterScreen() {
  const { t } = useTranslation();
  const shifts = useApiQuery(() => api().listMyRosterShifts());
  useReloadOnFocus(shifts.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/volunteer/assignments'));
  return (
    <StepScreen
      title={t('m.election.dutyRoster')}
      subtitle={t('m.election.dutyRosterLine')}
      steps={0}
      current={0}
      panelTop={56}
      gap={16}
      onBack={back}
      onRefresh={shifts.reload}
      refreshing={shifts.loading && shifts.data !== undefined}>
      <FeatureQueryView feature="election" query={shifts}>
        {(items) => {
          const ahead = upcoming(items);
          const rest = items.filter((item) => !ahead.includes(item));
          return (
            <>
              {ahead.length === 0 ? (
                <Label size={14} color={colors.textMuted}>
                  {t('m.election.noShifts')}
                </Label>
              ) : (
                ahead.map((item, index) => <ShiftCard key={item.assignmentId} item={item} reload={shifts.reload} next={index === 0} />)
              )}
              <Panel tone="amber">{t('m.election.followLaw')}</Panel>
              <Label size={13} color={colors.textMuted}>
                {t('m.election.privacy')}
              </Label>
              {rest.length > 0 ? (
                <>
                  <SectionTitle>{t('m.election.pastShifts')}</SectionTitle>
                  {rest.map((item) => (
                    <ShiftCard key={item.assignmentId} item={item} reload={shifts.reload} />
                  ))}
                </>
              ) : null}
            </>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}
