import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FigmaSearch } from '@/components/FigmaSearch';
import { FilterChip } from '@/components/FilterChip';
import { RedHeader } from '@/components/RedHeader';
import { Label, RedButton } from '@/features/identity/parts';
import { ProposalCard } from '@/features/proposals/ProposalCard';
import { api } from '@/lib/api';

// Waits for a pause in typing before asking the server again.
const SEARCH_DELAY_MS = 400;

type Show = 'area' | 'mine';

/**
 * M15 Our development ideas: published proposals for the member's area and their own, a plain word
 * search over titles, problems, solutions and references, and New proposal at the foot. Reached from
 * Community → More services (H13 shows only ideas). Figma's topic chips (Water, Roads, Jobs) are not
 * shown: the board is filtered by words, not by category.
 */
export default function ProposalsScreen() {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [words, setWords] = useState('');
  const [show, setShow] = useState<Show>('area');
  useEffect(() => {
    const timer = setTimeout(() => setWords(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const board = useApiQuery(() => api().getProposalBoard(words ? { q: words } : undefined), [words]);
  useReloadOnFocus(board.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  return (
    <View style={styles.page}>
      <RedHeader title={t('m.proposals.boardTitle')} onBack={back} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={board.loading && board.data !== undefined} onRefresh={board.reload} />}>
        <FigmaSearch value={text} onChangeText={setText} onSubmit={() => setWords(text.trim())} placeholder={t('m.proposals.search')} />
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.proposals.boardTitle')}>
          <FilterChip label={t('m.proposals.myArea')} selected={show === 'area'} onPress={() => setShow('area')} />
          <FilterChip label={t('m.proposals.mineHeading')} selected={show === 'mine'} onPress={() => setShow('mine')} />
        </View>
        <FeatureQueryView feature="proposals" query={board}>
          {(data) => {
            const items = show === 'area' ? data.area : data.mine;
            if (items.length > 0) return items.map((proposal) => <ProposalCard key={proposal.id} proposal={proposal} />);
            let empty = show === 'area' ? t('m.proposals.noArea') : t('m.proposals.noMine');
            if (words) empty = t('m.proposals.noMatches');
            return (
              <Label size={15} color={colors.textMuted}>
                {empty}
              </Label>
            );
          }}
        </FeatureQueryView>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <RedButton label={t('m.proposals.newProposal')} icon="add" onPress={() => router.push('/ideas/proposals/new')} />
      </SafeAreaView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 30, paddingTop: 30, paddingBottom: 30, gap: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 17, rowGap: 8 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 34, paddingBottom: 30, borderTopWidth: 1, borderTopColor: colors.border },
});
