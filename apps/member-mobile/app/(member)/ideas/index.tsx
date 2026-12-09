import Ionicons from '@expo/vector-icons/Ionicons';
import type { Idea } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { BareTextInput, Button, fontFamilyFor, useApiQuery, useLanguage, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { IdeaCard } from '@/features/ideas/IdeaCard';
import { api } from '@/lib/api';

type View_ = 'newest' | 'supported' | 'mine';

/**
 * H13 Community ideas, exactly as Figma draws it: Newest, Most supported and My ideas as three
 * buttons, the idea cards, the line that new ideas wait for a moderator (FR-IDEA-003), and Suggest an
 * idea at the bottom. The search button filters the list by words. Development proposals (M15) have
 * their own page under More services (the owner's choice, 9 Dec 2026).
 */
export default function IdeasScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const board = useApiQuery(() => api().getIdeaBoard());
  useReloadOnFocus(board.reload);
  const [view, setView] = useState<View_>(tab === 'mine' ? 'mine' : 'newest');
  const [searching, setSearching] = useState(false);
  const [words, setWords] = useState('');
  // An old link to the proposals tab now opens their own page.
  useEffect(() => {
    if (tab === 'proposals') router.replace('/ideas/proposals');
  }, [tab]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  const pick = (ideas: Idea[]) => {
    const wanted = words.trim().toLowerCase();
    return wanted ? ideas.filter((idea) => `${idea.title} ${idea.benefit}`.toLowerCase().includes(wanted)) : ideas;
  };

  return (
    <StepScreen
      title={t('m.ideas.communityIdeas')}
      subtitle={t('m.ideas.checkedByModerators')}
      steps={0}
      current={0}
      panelTop={52}
      gap={23}
      onBack={back}
      action={
        <Pressable
          onPress={() => {
            setSearching((open) => !open);
            setWords('');
          }}
          accessibilityRole="button"
          accessibilityLabel={searching ? t('m.ideas.closeSearch') : t('m.ideas.search')}
          accessibilityState={{ expanded: searching }}
          hitSlop={4}
          style={({ pressed }) => [styles.headerTile, (pressed || searching) && styles.headerTileOn]}>
          <Ionicons name="search" size={px(22)} color={identityColors.black} />
        </Pressable>
      }
      footer={<Button label={t('m.ideas.suggestIdea')} onPress={() => router.push('/ideas/new')} />}>
      {searching ? (
        <View style={styles.searchBox}>
          <Ionicons name="search" size={px(18)} color={colors.textMuted} />
          <BareTextInput
            value={words}
            onChangeText={setWords}
            label={t('m.ideas.search')}
            placeholder={t('m.ideas.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            autoFocus
            style={[styles.searchInput, { fontFamily: fontFamilyFor(language, 400) }]}
          />
        </View>
      ) : null}
      <View style={styles.chips} accessibilityRole="tablist" accessibilityLabel={t('m.ideas.show')}>
        {(['newest', 'supported', 'mine'] as const).map((key) => {
          const on = key === view;
          return (
            <Pressable
              key={key}
              onPress={() => setView(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.chip, on ? styles.chipOn : styles.chipOff, pressed && styles.pressed]}>
              <Label size={15} weight={600} color={on ? colors.onPrimary : identityColors.black}>
                {t(`m.ideas.view_${key}`)}
              </Label>
            </Pressable>
          );
        })}
      </View>
      <FeatureQueryView feature="ideas" query={board}>
        {(data) => {
          const ideas =
            view === 'mine'
              ? pick(data.mine)
              : view === 'supported'
                ? pick([...data.local].sort((a, b) => b.supports - a.supports))
                : pick([...data.local].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
          return (
            <View style={styles.listAndNote}>
              {ideas.length === 0 ? (
                <View style={styles.empty}>
                  <Label size={13} color={colors.textMuted}>
                    {words.trim() ? t('m.ideas.noMatches') : view === 'mine' ? t('m.ideas.noMine') : t('m.ideas.noLocal')}
                  </Label>
                </View>
              ) : (
                <View style={styles.list}>
                  {ideas.map((idea) => (
                    <IdeaCard key={idea.id} idea={idea} onChanged={board.reload} />
                  ))}
                </View>
              )}
              <View style={styles.note} accessible accessibilityRole="text">
                <Ionicons name="information-circle-outline" size={px(20)} color={colors.textSecondary} />
                <Label size={13} color={colors.textMuted} style={styles.flex}>
                  {t('m.ideas.moderationNotice')}
                </Label>
              </View>
            </View>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  headerTile: { width: 45, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  headerTileOn: { backgroundColor: colors.track },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 50,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  // Figma 67:2889: the three view buttons, 11 apart.
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  chip: { minHeight: 41, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  // Figma 67:3158: the cards 16 apart, the note 26 under them.
  listAndNote: { gap: 26 },
  list: { gap: 16 },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14, borderRadius: 15, backgroundColor: colors.card },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.track },
});
