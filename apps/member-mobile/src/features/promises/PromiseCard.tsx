import type { PromiseSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { PromiseKindTag, PromiseStatusTag } from './PromiseTags';

/**
 * One promise in M18: status and kind pills, reference, title, and the due date with when it was last
 * checked; it opens M19. The kind is on every card (FR-PRM-004).
 */
export function PromiseCard({ promise }: { promise: PromiseSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(promise.titleEn, promise.titleTa);
  const kind = t(`m.promises.kind_${promise.kind}`);
  const status = t(`m.promises.status_${promise.status}`);
  const office = localized(promise.officeEn, promise.officeTa);
  const due = formatDate(promise.dueDate, language);
  const when = promise.status === 'delayed' ? t('m.promises.wasDue', { date: due }) : t('m.promises.dueOn', { date: due });
  const checked = promise.lastVerifiedAt ? t('m.promises.checkedOn', { date: formatDate(promise.lastVerifiedAt, language) }) : null;
  const line = [when, checked].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/promises/[id]', params: { id: promise.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${kind}. ${status}. ${office}. ${line}. ${promise.promiseRef}`}
      accessibilityHint={t('m.promises.opensPromise')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <PromiseStatusTag status={promise.status} />
        <PromiseKindTag kind={promise.kind} />
        <View style={styles.flex} />
        <Label size={13} color={colors.textMuted}>
          {promise.promiseRef}
        </Label>
      </View>
      <Label size={15} weight={700} color={identityColors.black}>
        {title}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {`${office} · ${line}`}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  card: {
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  top: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
});
