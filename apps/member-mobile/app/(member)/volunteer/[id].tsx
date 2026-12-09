import Ionicons from '@expo/vector-icons/Ionicons';
import type { VolunteerOffer, VolunteerOpportunity } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  Button,
  confirmAction,
  Notice,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
  useReloadOnFocus,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Divider, Label, PlainButton } from '@/features/identity/parts';
import { ShareIcon } from '@/features/issues/ReportIcons';
import { shareText } from '@/features/referrals/copyOrShare';
import { briefingWhen, shiftHours } from '@/features/volunteer/labels';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * H11 Opportunity, exactly as Figma draws it: the pink cover with its state, the title, the card of
 * when / where / what is needed (with "Match" when the member's skills fit), then the text card.
 * FR-VOL-004 wants all five briefing elements before an offer: what to bring and the coordinating
 * team are in the text card's grey line (the owner's choice, 8 Dec 2026). The coordinating team
 * decides each offer (FR-VOL-005); an offer can be taken back while it waits.
 */
export default function OpportunityScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const opportunity = useApiQuery(() => api().getVolunteerOpportunity(id), [id]);
  useReloadOnFocus(opportunity.reload);
  const [sentRef, setSentRef] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/volunteer'));

  const offer = useApiAction(async () => {
    const made = await api().offerToVolunteer(id);
    setSentRef(made.offerRef);
    opportunity.reload();
  });
  const withdraw = useApiAction(async () => {
    const confirmed = await confirmAction({
      title: t('m.volunteer.withdrawTitle'),
      message: t('m.volunteer.withdrawBody'),
      confirmLabel: t('m.volunteer.withdrawOffer'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;
    await api().withdrawVolunteerOffer(id);
    setSentRef(null);
    opportunity.reload();
  });

  const data = opportunity.data;
  const myOffer = data?.myOffer && data.myOffer.state !== 'withdrawn' ? data.myOffer : null;
  const open = data ? data.state === 'open' && new Date(data.startsAt).getTime() > Date.now() : false;
  const busy = offer.busy || withdraw.busy;
  const error = offer.error ?? withdraw.error;

  const share = data
    ? async () => {
        await shareText(
          t('m.volunteer.shareMessage', {
            title: localized(data.titleEn, data.titleTa),
            when: briefingWhen(data.startsAt, data.endsAt, language),
            place: localized(data.placeEn, data.placeTa),
          }),
        );
      }
    : null;

  // Figma's footer: Offer to help and Not this time; once offered, the way to the assignment instead.
  const footer = !data ? undefined : open && !myOffer ? (
    <>
      <Button
        label={t('m.volunteer.offerToHelp')}
        icon="hand-left-outline"
        busy={offer.busy}
        disabled={busy}
        accessibilityHint={t('m.volunteer.offerHint')}
        onPress={() => void offer.run()}
      />
      <PlainButton label={t('m.volunteer.notThisTime')} onPress={back} />
    </>
  ) : myOffer && (myOffer.state === 'offered' || myOffer.state === 'confirmed') ? (
    <>
      <Button label={t('m.volunteer.myAssignments')} onPress={() => router.push('/volunteer/assignments')} />
      {myOffer.state === 'offered' ? <PlainButton label={t('m.volunteer.withdrawOffer')} onPress={() => void withdraw.run()} /> : null}
    </>
  ) : undefined;

  return (
    <StepScreen
      title={t('m.volunteer.briefingTitle')}
      steps={0}
      current={0}
      panelTop={41}
      gap={20}
      onBack={back}
      footer={footer}
      action={
        share ? (
          <Pressable
            onPress={() => void share()}
            accessibilityRole="button"
            accessibilityLabel={t('m.volunteer.share')}
            hitSlop={4}
            style={({ pressed }) => [styles.share, pressed && styles.sharePressed]}>
            <ShareIcon color={identityColors.black} />
          </Pressable>
        ) : null
      }>
      {sentRef ? <Notice tone="success">{t('m.volunteer.offerSent', { reference: sentRef })}</Notice> : null}
      {error ? <Notice tone="error">{errorMessage(t, error, 'volunteer')}</Notice> : null}
      <FeatureQueryView feature="volunteer" query={opportunity}>
        {(loaded) => <Briefing opportunity={loaded} myOffer={myOffer} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function Briefing({ opportunity, myOffer }: { opportunity: VolunteerOpportunity; myOffer: VolunteerOffer | null }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  // The member's own skills, for "Match"; without a profile there is simply no match.
  const skills = useApiQuery(() => api().getVolunteerSkills(), []);
  const mine = new Set(skills.data?.profile?.skills ?? []);
  const match = opportunity.skills.some((skill) => mine.has(skill));
  const skillNames = opportunity.skills
    .map((key) => skills.data?.skills.find((skill) => skill.key === key))
    .filter((skill) => skill !== undefined)
    .map((skill) => localized(skill.nameEn, skill.nameTa));
  const needs = match ? t('m.volunteer.matchesSkills') : skillNames.length > 0 ? skillNames.join(', ') : t('m.volunteer.noSkillsNeeded');
  const where = opportunity.remote ? t('m.volunteer.areaRemote') : t(`m.volunteer.areaLevel_${opportunity.areaLevel}`, { defaultValue: '' });

  return (
    <>
      <View style={styles.cover}>
        <StatePill opportunity={opportunity} myOffer={myOffer} />
      </View>
      <View style={styles.titleBlock}>
        <Label size={22} weight={700} color={identityColors.black} header>
          {localized(opportunity.titleEn, opportunity.titleTa)}
        </Label>
        <View style={styles.cards}>
          <View style={styles.rowsCard}>
            <BriefingRow
              icon="bulb-outline"
              title={briefingWhen(opportunity.startsAt, opportunity.endsAt, language)}
              detail={t('m.volunteer.shiftLength', { count: shiftHours(opportunity.startsAt, opportunity.endsAt) })}
            />
            <Divider />
            <BriefingRow icon="eye-outline" title={localized(opportunity.placeEn, opportunity.placeTa)} detail={where} />
            <Divider />
            <BriefingRow
              icon="person-outline"
              title={t('m.volunteer.needed', { role: localized(opportunity.roleEn, opportunity.roleTa) })}
              detail={needs}
              right={match ? <MatchPill /> : null}
            />
          </View>
          <View style={styles.textCard}>
            <Label size={15} weight={700} color={identityColors.black}>
              {localized(opportunity.descriptionEn, opportunity.descriptionTa)}
            </Label>
            <Label size={13} color={colors.textMuted}>
              {t('m.volunteer.bringAndTeam', {
                bring: localized(opportunity.bringEn, opportunity.bringTa),
                team: localized(opportunity.teamEn, opportunity.teamTa),
              })}
            </Label>
          </View>
        </View>
      </View>
    </>
  );
}

/** Figma 63:2318: the cover's pill. The member's own offer state once they offered, otherwise the opportunity's. */
function StatePill({ opportunity, myOffer }: { opportunity: VolunteerOpportunity; myOffer: VolunteerOffer | null }) {
  const { t } = useTranslation();
  const label = myOffer ? t(`m.volunteer.offerState_${myOffer.state}`) : t(`m.volunteer.opportunity_${opportunity.state}`);
  const tone =
    myOffer?.state === 'confirmed'
      ? { background: homeColors.shortcutGreen, color: homeColors.shortcutGreenIcon }
      : opportunity.state === 'open' || myOffer
        ? { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon }
        : { background: colors.surfaceVariant, color: colors.textSecondary };
  return (
    <View style={[styles.pill, { backgroundColor: tone.background }]}>
      <Label size={13} weight={600} color={tone.color}>
        {label}
      </Label>
    </View>
  );
}

/** One line of Figma's briefing card: the amber icon tile, the bold line and the grey one under it. */
function BriefingRow({ icon, title, detail, right }: { icon: IconName; title: string; detail: string; right?: ReactNode }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={[title, detail].filter(Boolean).join('. ')}>
      <View style={styles.tile}>
        <Ionicons name={icon} size={px(22)} color={homeColors.shortcutAmberIcon} />
      </View>
      <View style={styles.rowText}>
        <Label size={15} weight={700} color={colors.text}>
          {title}
        </Label>
        {detail ? (
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Figma 64:2352: the green "Match" pill with its tick. */
function MatchPill() {
  const { t } = useTranslation();
  return (
    <View style={styles.match}>
      <Ionicons name="checkmark" size={px(12)} color={homeColors.shortcutGreenIcon} />
      <Label size={13} weight={500} color={homeColors.shortcutGreenIcon}>
        {t('m.volunteer.match')}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  share: { width: 45, height: 41, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.page },
  sharePressed: { backgroundColor: colors.track },
  // Figma 63:2317: 113 tall, the pill 12 in and 11 down.
  cover: { height: 113, borderRadius: 15, paddingLeft: 12, paddingTop: 11, backgroundColor: identityColors.issueCover },
  pill: { height: 24, minWidth: 88, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  titleBlock: { gap: 18 },
  cards: { gap: 16 },
  // Figma 64:2322: the rows sit 24 in from the left and 43 from the right, 13 either side of each line.
  rowsCard: {
    gap: 13,
    paddingTop: 21,
    paddingBottom: 19,
    paddingLeft: 24,
    paddingRight: 43,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 39 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.shortcutAmber },
  rowText: { flex: 1, minWidth: 0 },
  match: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 12, borderRadius: 10, backgroundColor: homeColors.shortcutGreen },
  // Figma 64:2360: 11 in on every side, the bold line 8 above the grey one.
  textCard: { gap: 8, padding: 11, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
});
