import Ionicons from '@expo/vector-icons/Ionicons';
import type { TownHall } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, px, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill, PlainButton } from '@/features/identity/parts';
import { Segmented } from '@/features/profile/parts';
import { STATE_PILL } from '@/features/townhalls/labels';
import { api } from '@/lib/api';

type Shelf = 'upcoming' | 'live' | 'past';

function shelfOf(townHall: TownHall): Shelf | null {
  if (townHall.state === 'live') return 'live';
  if (townHall.state === 'scheduled') return 'upcoming';
  if (townHall.state === 'ended' || townHall.state === 'cancelled') return 'past';
  return null;
}

function minutesOf(townHall: TownHall): number {
  return Math.max(0, Math.round((Date.parse(townHall.endsAt) - Date.parse(townHall.startsAt)) / 60000));
}

/**
 * M23 Town halls: upcoming, live and past sessions where members ask the leaders questions. The first
 * session is the large card (with Watch and Transcript after it has ended), the rest are rows, as
 * Figma draws past town halls. Figma's search across transcripts is not built: the list cannot be
 * searched yet (each session's questions can, in M22).
 */
export default function TownHallsScreen() {
  const { t } = useTranslation();
  const townHalls = useApiQuery(() => api().listTownHalls());
  useReloadOnFocus(townHalls.reload);
  const [chosen, setChosen] = useState<Shelf | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));
  const items = townHalls.data ?? [];
  // Opens on what is live, if anything is.
  const shelf = chosen ?? (items.some((item) => item.state === 'live') ? 'live' : 'upcoming');

  return (
    <StepScreen
      title={t('m.townHalls.title')}
      subtitle={t('m.townHalls.intro')}
      steps={0}
      current={0}
      panelTop={45}
      gap={16}
      onBack={back}
      onRefresh={townHalls.reload}
      refreshing={townHalls.loading && townHalls.data !== undefined}>
      <Segmented
        label={t('m.townHalls.show')}
        selected={shelf}
        onSelect={setChosen}
        options={[
          { key: 'upcoming', label: t('m.townHalls.upcoming') },
          { key: 'live', label: t('m.townHalls.live') },
          { key: 'past', label: t('m.townHalls.past') },
        ]}
      />
      <FeatureQueryView feature="townHalls" query={townHalls}>
        {(all) => {
          const shown = all
            .filter((item) => shelfOf(item) === shelf)
            .sort((a, b) => (shelf === 'past' ? b.startsAt.localeCompare(a.startsAt) : a.startsAt.localeCompare(b.startsAt)));
          const [first, ...rest] = shown;
          if (!first) {
            return (
              <Label size={14} color={colors.textMuted}>
                {t(`m.townHalls.empty_${shelf}`)}
              </Label>
            );
          }
          return (
            <>
              <FirstCard townHall={first} />
              {rest.length > 0 ? (
                <Card style={styles.rows}>
                  {rest.map((townHall, index) => (
                    <Fragment key={townHall.id}>
                      {index > 0 ? <Divider /> : null}
                      <Row townHall={townHall} />
                    </Fragment>
                  ))}
                </Card>
              ) : null}
              {shelf === 'past' ? <Panel tone="grey">{t('m.townHalls.writtenReplies')}</Panel> : null}
            </>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}

function open(townHall: TownHall) {
  router.push({ pathname: '/town-halls/[id]', params: { id: townHall.id } });
}

/** The large card: pink media block with the state or length, the title, when, and Watch / Transcript once it has ended. */
function FirstCard({ townHall }: { townHall: TownHall }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(townHall.titleEn, townHall.titleTa);
  const ended = townHall.state === 'ended';
  const when = `${formatDateTime(townHall.startsAt, language)} · ${t(`m.townHalls.language_${townHall.language}`)}`;
  return (
    <View style={styles.first}>
      <Pressable onPress={() => open(townHall)} accessibilityRole="button" accessibilityLabel={`${title}. ${when}`} accessibilityHint={t('m.townHalls.opensSession')} style={styles.firstTop}>
        <View style={styles.thumbLarge}>
          {ended ? (
            <Pill tone="red" label={t('m.townHalls.minutes', { count: minutesOf(townHall) })} />
          ) : (
            <Pill tone={STATE_PILL[townHall.state]} label={t(`m.townHalls.state_${townHall.state}`)} />
          )}
        </View>
        <Label size={15} weight={700} color={identityColors.black}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {`${localized(townHall.speakersEn, townHall.speakersTa)} · ${when}`}
        </Label>
      </Pressable>
      {ended ? (
        <View style={styles.buttons}>
          {townHall.recordingUrl ? (
            <View style={styles.flex}>
              <PlainButton label={t('m.townHalls.watch')} icon="play" onPress={() => void Linking.openURL(townHall.recordingUrl ?? '')} />
            </View>
          ) : null}
          <View style={styles.flex}>
            <PlainButton label={t('m.townHalls.transcript')} icon="list-outline" onPress={() => open(townHall)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** A row: pink thumbnail, title, date and length, chevron. */
function Row({ townHall }: { townHall: TownHall }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(townHall.titleEn, townHall.titleTa);
  const line = `${formatDate(townHall.startsAt, language)} · ${t('m.townHalls.minutes', { count: minutesOf(townHall) })}`;
  return (
    <Pressable
      onPress={() => open(townHall)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}. ${t(`m.townHalls.state_${townHall.state}`)}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.thumb} />
      <View style={styles.flex}>
        <Label size={14} weight={700} color={identityColors.black}>
          {title}
        </Label>
        <Label size={12} color={colors.textMuted}>
          {townHall.state === 'cancelled' ? `${line} · ${t('m.townHalls.state_cancelled')}` : line}
        </Label>
      </View>
      <Ionicons name="chevron-forward" size={px(20)} color={colors.textSecondary} accessible={false} />
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  first: { gap: 10, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  firstTop: { gap: 8 },
  thumbLarge: { height: 112, borderRadius: 15, backgroundColor: identityColors.dangerPanel, padding: 11, alignItems: 'flex-start' },
  buttons: { flexDirection: 'row', gap: 4 },
  rows: { paddingHorizontal: 10, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 10 },
  thumb: { width: 131, height: 69, borderRadius: 15, backgroundColor: identityColors.dangerPanel },
});
