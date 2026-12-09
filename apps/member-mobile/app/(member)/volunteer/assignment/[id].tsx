import Ionicons from '@expo/vector-icons/Ionicons';
import type { VolunteerOfferItem } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  Button,
  confirmAction,
  formatShortTime,
  formatWeekdayDayMonth,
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
import { ZigzagEdge } from '@/components/ZigzagEdge';
import { Divider, Label, PlainButton } from '@/features/identity/parts';
import { addToCalendar } from '@/features/volunteer/addToCalendar';
import { ContactForm, ContactSent } from '@/features/volunteer/ContactCoordinator';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type IconName = ComponentProps<typeof Ionicons>['name'];
type ContactKind = 'message' | 'change_request';

/**
 * H12 My assignment, exactly as Figma draws it: the red header with the role, the event and day and
 * the offer's state; the card of report time, meeting point, team and what to bring; "Contact your
 * lead" (the team desk's number, only once confirmed, and in-app messages: personal numbers stay
 * private, FR-VOL-007); the evening-before reminder; Add to calendar and Request a change or cancel.
 */
export default function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const offers = useApiQuery(() => api().listMyVolunteerOffers(), []);
  useReloadOnFocus(offers.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/volunteer/assignments'));

  return (
    <View style={styles.page}>
      <FeatureQueryView feature="volunteer" query={offers}>
        {(items) => {
          const item = items.find((entry) => entry.offer.id === id);
          return item ? <Assignment item={item} onBack={back} reload={offers.reload} /> : <Missing onBack={back} />;
        }}
      </FeatureQueryView>
    </View>
  );
}

function Missing({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <Header title={t('m.volunteer.myAssignments')} line="" state={null} onBack={onBack} />
      <View style={styles.missing}>
        <Notice tone="info">{t('m.volunteer.assignmentGone')}</Notice>
      </View>
    </>
  );
}

function Assignment({ item, onBack, reload }: { item: VolunteerOfferItem; onBack: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const [contact, setContact] = useState<ContactKind | null>(null);
  const [sent, setSent] = useState<ContactKind | null>(null);
  const { offer, opportunity } = item;
  const confirmed = offer.state === 'confirmed';
  const reportAt = offer.reportAt ?? opportunity.startsAt;
  const role = offer.roleEn ? localized(offer.roleEn, offer.roleTa ?? '') : localized(opportunity.roleEn, opportunity.roleTa);
  const title = localized(opportunity.titleEn, opportunity.titleTa);
  const meetAt = offer.meetingPointEn ? localized(offer.meetingPointEn, offer.meetingPointTa ?? '') : localized(opportunity.placeEn, opportunity.placeTa);
  const ahead = new Date(reportAt).getTime() > Date.now();

  const calendar = useApiAction(async () => {
    await addToCalendar(
      {
        uid: offer.offerRef,
        title: `${role} · ${title}`,
        startsAt: reportAt,
        endsAt: opportunity.endsAt,
        place: meetAt,
        notes: t('m.volunteer.calendarNotes', {
          bring: localized(opportunity.bringEn, opportunity.bringTa),
          team: localized(opportunity.teamEn, opportunity.teamTa),
          reference: offer.offerRef,
        }),
      },
      t('m.volunteer.addToCalendar'),
    );
  });
  const withdraw = useApiAction(async () => {
    const yes = await confirmAction({
      title: t('m.volunteer.withdrawTitle'),
      message: t('m.volunteer.withdrawBody'),
      confirmLabel: t('m.volunteer.withdrawOffer'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!yes) return;
    await api().withdrawVolunteerOffer(opportunity.id);
    reload();
  });
  const done = (kind: ContactKind) => {
    setSent(kind);
    setContact(null);
    reload();
  };

  const rows: { label: string; value: string }[] = [
    { label: t('m.volunteer.reportTime'), value: formatShortTime(reportAt, language) },
    { label: t('m.volunteer.meetAt'), value: meetAt },
    { label: t('m.volunteer.teamLead'), value: localized(opportunity.teamEn, opportunity.teamTa) },
    { label: t('m.volunteer.bringShort'), value: localized(opportunity.bringEn, opportunity.bringTa) },
  ];

  return (
    <>
      <Header
        title={role}
        line={`${title} · ${formatWeekdayDayMonth(opportunity.startsAt, language)}`}
        state={offer.state}
        onBack={onBack}
      />
      <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          {offer.decisionReason && !confirmed ? <Notice tone="info">{offer.decisionReason}</Notice> : null}
          {sent ? <ContactSent kind={sent} /> : null}
          {calendar.error ? <Notice tone="error">{t('m.volunteer.calendarFailed')}</Notice> : null}
          {withdraw.error ? <Notice tone="error">{errorMessage(t, withdraw.error, 'volunteer')}</Notice> : null}

          <View style={styles.details}>
            {rows.map((row, index) => (
              <View key={row.label} style={styles.detailBlock}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.detailRow} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
                  <Label size={15} color={colors.textMuted}>
                    {row.label}
                  </Label>
                  <Label size={13} weight={700} color={identityColors.black} align="right" style={styles.detailValue}>
                    {row.value}
                  </Label>
                </View>
              </View>
            ))}
          </View>

          {contact === 'message' ? (
            <ContactForm offerId={offer.id} kind="message" onSent={() => done('message')} onCancel={() => setContact(null)} />
          ) : (
            <View style={styles.contact}>
              <Label size={13} weight={700} color={identityColors.black} header>
                {t('m.volunteer.contactLead')}
              </Label>
              <View style={styles.contactButtons}>
                {confirmed && offer.deskPhone ? (
                  <ContactButton
                    icon="call-outline"
                    label={t('m.volunteer.callDesk')}
                    hint={t('m.volunteer.callDeskHint')}
                    onPress={() => void Linking.openURL(`tel:${offer.deskPhone}`)}
                  />
                ) : null}
                <ContactButton icon="chatbox-ellipses-outline" label={t('m.volunteer.message')} onPress={() => setContact('message')} />
              </View>
              <Label size={13} color={colors.textMuted}>
                {t('m.volunteer.callsThroughDesk')}
              </Label>
            </View>
          )}

          {confirmed && ahead ? (
            <View style={styles.reminder} accessible accessibilityLabel={t('m.volunteer.reminderSet')}>
              <Ionicons name="notifications-outline" size={px(18)} color={homeColors.shortcutBlueIcon} />
              <Label size={13} color={homeColors.shortcutBlueIcon} style={styles.flex}>
                {t('m.volunteer.reminderSet')}
              </Label>
            </View>
          ) : null}

          {contact === 'change_request' ? (
            <ContactForm offerId={offer.id} kind="change_request" onSent={() => done('change_request')} onCancel={() => setContact(null)} />
          ) : null}
        </View>
      </ScrollView>

      {confirmed || offer.state === 'offered' ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <View style={styles.footerColumn}>
            {confirmed ? (
              <>
                <Button label={t('m.volunteer.addToCalendar')} icon="calendar-outline" busy={calendar.busy} onPress={() => void calendar.run()} />
                <PlainButton label={t('m.volunteer.requestChangeOrCancel')} onPress={() => setContact('change_request')} />
              </>
            ) : (
              <PlainButton label={t('m.volunteer.withdrawOffer')} onPress={() => void withdraw.run()} />
            )}
          </View>
        </SafeAreaView>
      ) : null}
    </>
  );
}

/** Figma 64:2377: the red header, the see-through back tile and the state pill, the role and the day. */
function Header({ title, line, state, onBack }: { title: string; line: string; state: VolunteerOfferItem['offer']['state'] | null; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={styles.heroTop}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('m.common.back')}
            hitSlop={4}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={px(22)} color={colors.onPrimary} />
          </Pressable>
          {state ? <StatePill state={state} /> : null}
        </View>
        <Label size={26} weight={700} color={colors.onPrimary} header>
          {title}
        </Label>
        {line ? (
          <Label size={13} color={colors.onPrimary}>
            {line}
          </Label>
        ) : null}
      </SafeAreaView>
      <ZigzagEdge />
    </>
  );
}

/** Figma 64:2480: "✓ Confirmed" in green; any other state in its own words. */
function StatePill({ state }: { state: VolunteerOfferItem['offer']['state'] }) {
  const { t } = useTranslation();
  const confirmed = state === 'confirmed';
  const color = confirmed ? homeColors.shortcutGreenIcon : state === 'offered' ? homeColors.shortcutAmberIcon : colors.textSecondary;
  const background = confirmed ? homeColors.shortcutGreen : state === 'offered' ? homeColors.shortcutAmber : colors.surfaceVariant;
  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      {confirmed ? <Ionicons name="checkmark" size={px(12)} color={color} /> : null}
      <Label size={13} weight={600} color={color}>
        {t(`m.volunteer.offerState_${state}`)}
      </Label>
    </View>
  );
}

function ContactButton({ icon, label, hint, onPress }: { icon: IconName; label: string; hint?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.contactButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={px(17)} color={identityColors.black} />
      <Label size={13} weight={500} color={identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.card },
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  // Figma: the back tile 6 under the status bar, the title 24 under the tile, 22 above the zig-zag.
  hero: { backgroundColor: colors.primary, paddingHorizontal: 31, paddingTop: 6, paddingBottom: 22, gap: 3 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 21 },
  back: { width: 45, height: 41, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.heroButton },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, height: 24, minWidth: 88, paddingHorizontal: 10, borderRadius: 10 },
  panel: { flex: 1, backgroundColor: colors.page },
  panelContent: { flexGrow: 1, paddingTop: 49, paddingBottom: 32, paddingHorizontal: 30 },
  column: { width: '100%', maxWidth: 380, alignSelf: 'center', gap: 25 },
  missing: { padding: 30 },
  // Figma 64:2551: rows 21 tall, a line 13 either side between them.
  details: {
    gap: 13,
    paddingTop: 15,
    paddingBottom: 17,
    paddingLeft: 11,
    paddingRight: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  detailBlock: { gap: 13 },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 21 },
  detailValue: { flexShrink: 1 },
  // Figma 65:2590: the heading, the two buttons 19 under it, the note 6 under them.
  contact: { gap: 6, padding: 11, paddingBottom: 22, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  contactButtons: { flexDirection: 'row', gap: 13, marginTop: 13 },
  contactButton: {
    width: 158,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  // Figma 66:2594: the light blue reminder strip.
  reminder: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 41, paddingHorizontal: 14, borderRadius: 15, backgroundColor: homeColors.shortcutBlue },
  footer: { backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, paddingHorizontal: 29, paddingTop: 22, paddingBottom: 18 },
  footerColumn: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 14 },
});
