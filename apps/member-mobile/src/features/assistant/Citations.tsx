import Ionicons from '@expo/vector-icons/Ionicons';
import type { AssistantCitation } from '@my-people/api-client';
import { Linking, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/**
 * Official text quoted word for word from an approved source, kept apart from the AI explanation and
 * labelled as such (FR-AIA-004), then M28's blue "Source:" pills with version and publisher (FR-AIA-003);
 * a source with a link opens it.
 */
export function Citations({ citations }: { citations: AssistantCitation[] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  if (citations.length === 0) return null;
  const quotes = citations.flatMap((citation) => citation.quotes.map((quote, index) => ({ key: `${citation.sourceId}-${index}`, quote, citation })));
  return (
    <View style={styles.box}>
      {quotes.map(({ key, quote, citation }) => (
        <View key={key} style={styles.official}>
          <Label size={12} weight={700} color={colors.primary}>
            {t('m.assistant.officialText')}
          </Label>
          <Label size={14}>{`“${quote.text}”`}</Label>
          <Label size={12} color={colors.textMuted}>
            {t('m.assistant.officialFrom', { title: localized(citation.titleEn, citation.titleTa) })}
          </Label>
        </View>
      ))}
      {citations.map((citation) => {
        const title = localized(citation.titleEn, citation.titleTa);
        const detail = `${t(`m.assistant.kind_${citation.kind}`)} · ${t('m.assistant.sourceDetail', { version: citation.version, publisher: citation.publisher })}`;
        const url = citation.sourceUrl;
        return (
          <View key={citation.sourceId} style={styles.source}>
            <Pressable
              onPress={url ? () => void Linking.openURL(url) : undefined}
              disabled={!url}
              accessibilityRole={url ? 'link' : 'text'}
              accessibilityLabel={`${t('m.assistant.sourceLabel', { title })}. ${detail}`}
              style={styles.pill}>
              <Ionicons name="document-text-outline" size={px(13)} color={identityColors.infoText} accessible={false} />
              <Label size={13} weight={700} color={identityColors.infoText}>
                {t('m.assistant.sourceLabel', { title })}
              </Label>
            </Pressable>
            <Label size={12} color={colors.textMuted}>
              {detail}
            </Label>
          </View>
        );
      })}
    </View>
  );
}

const styles = figmaStyles({
  box: { gap: 8 },
  official: { gap: 4, padding: 10, borderRadius: 10, borderLeftWidth: 4, borderLeftColor: colors.primary, backgroundColor: colors.page },
  source: { gap: 4, alignItems: 'flex-start' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 12, backgroundColor: identityColors.infoPanel },
});
