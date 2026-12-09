import type { CourseCard as Course } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDayMonth, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/**
 * One course as Figma H15 draws it: the pink cover, the title and "5 lessons · 25 min · Tamil,
 * English" (every course is written in both languages). A finished course says when instead of
 * its languages. Opens the course.
 */
export function CourseRow({ course }: { course: Course }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(course.titleEn, course.titleTa);
  const size = [
    t('m.learning.lessonCount', { count: course.lessons }),
    t('m.learning.minutesShort', { count: course.minutes }),
    course.completedAt ? t('m.learning.finishedOn', { date: formatDayMonth(course.completedAt, language) }) : t('m.learning.languages'),
  ].join(' · ');

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/learning/[course]', params: { course: course.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${size}`}
      accessibilityHint={t('m.learning.opensCourse')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.cover} />
      <View style={styles.text}>
        <Label size={15} weight={700} color={identityColors.black}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {size}
        </Label>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Figma 67:3364: 89 tall, 10 in, the 131 × 69 cover and the words 18 after it.
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 89, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
  cover: { width: 131, height: 69, borderRadius: 10, backgroundColor: identityColors.courseCover },
  text: { flex: 1, minWidth: 0 },
});
