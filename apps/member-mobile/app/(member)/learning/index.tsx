import Ionicons from '@expo/vector-icons/Ionicons';
import type { CourseCard as Course } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { Notice, useApiAction, useApiQuery, useLocalized, useMember, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { PanelTabs } from '@/components/PanelTabs';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { CourseRow } from '@/features/learning/CourseCard';
import { resumeLesson } from '@/features/learning/lessons';
import { loadCourse } from '@/features/learning/offlineCourse';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Shelf = 'courses' | 'history';

/**
 * H15 Learning, exactly as Figma draws it: the bar of courses finished, Courses and My history, the
 * gold Continue card for the course in progress with Resume, All courses, and the line that opened
 * lessons stay readable offline (each opened course is kept on the phone, offlineCourse.ts).
 */
export default function LearningScreen() {
  const { t } = useTranslation();
  const [shelf, setShelf] = useState<Shelf>('courses');
  const catalogue = useApiQuery(() => api().getCourseCatalogue());
  useReloadOnFocus(catalogue.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  const data = catalogue.data;
  const all = data ? [...data.mine, ...data.available, ...data.completed] : [];
  const total = new Set(all.map((course) => course.id)).size;
  const finished = data?.completed.length ?? 0;

  return (
    <StepScreen title={t('m.learning.title')} steps={total} current={finished} gap={0} onBack={back}>
      <View style={styles.tabs}>
        <PanelTabs
          label={t('m.learning.show')}
          selected={shelf}
          onSelect={setShelf}
          tabWidth={178}
          gap={21}
          options={[
            { key: 'courses', label: t('m.learning.coursesTab') },
            { key: 'history', label: t('m.learning.historyTab') },
          ]}
        />
      </View>
      <FeatureQueryView feature="learning" query={catalogue}>
        {(loaded) => {
          const inProgress = loaded.mine.find((course) => !course.completedAt);
          const courses = shelf === 'history' ? loaded.completed : [...loaded.mine.filter((c) => c.id !== inProgress?.id), ...loaded.available];
          return (
            <>
              {shelf === 'courses' && inProgress ? <ContinueCard course={inProgress} /> : null}
              <Label size={15} weight={700} color={colors.textSecondary} header style={styles.heading}>
                {shelf === 'history' ? t('m.learning.historyHeading') : t('m.learning.allCourses')}
              </Label>
              {courses.length === 0 ? (
                <View style={styles.empty}>
                  <Label size={13} color={colors.textMuted}>
                    {shelf === 'history' ? t('m.learning.empty_completed') : t('m.learning.empty_available')}
                  </Label>
                </View>
              ) : (
                <View style={styles.list}>
                  {courses.map((course) => (
                    <CourseRow key={course.id} course={course} />
                  ))}
                </View>
              )}
              <View style={styles.offline}>
                <Ionicons name="download-outline" size={px(13)} color={colors.textMuted} />
                <Label size={13} color={colors.textMuted} style={styles.flex}>
                  {t('m.learning.offlineNote')}
                </Label>
              </View>
            </>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}

/** Figma 67:3328: the gold card of the course in progress, its bar, "Lesson 3 of 6" and Resume. */
function ContinueCard({ course }: { course: Course }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const member = useMember();
  const lessonNumber = Math.min(course.lessons, (course.resumePosition ?? course.completedLessons + 1) || 1);
  const resume = useApiAction(async () => {
    const detail = await loadCourse(course.id, member.id);
    const lesson = resumeLesson(detail);
    if (lesson) router.push({ pathname: '/learning/[course]/[lesson]', params: { course: course.id, lesson: lesson.id } });
    else router.push({ pathname: '/learning/[course]', params: { course: course.id } });
  });
  const share = course.lessons > 0 ? course.completedLessons / course.lessons : 0;
  const title = localized(course.titleEn, course.titleTa);

  return (
    <View style={styles.continue}>
      <View style={styles.pill}>
        <Label size={13} weight={700} color={homeColors.shortcutAmberIcon}>
          {t('m.learning.continue')}
        </Label>
      </View>
      <View style={styles.continueBody}>
        <Label size={18} weight={700} color={identityColors.black}>
          {title}
        </Label>
        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${Math.round(share * 100)}%` }]} />
        </View>
        <View style={styles.continueRow}>
          <Label size={13} color={colors.textMuted}>
            {t('m.learning.lessonOf', { number: lessonNumber, total: course.lessons })}
          </Label>
          <Pressable
            onPress={() => void resume.run()}
            disabled={resume.busy}
            accessibilityRole="button"
            accessibilityLabel={`${t('m.learning.resume')}: ${title}`}
            style={({ pressed }) => [styles.resume, pressed && styles.pressed]}>
            <Label size={15} weight={700} color={colors.onPrimary}>
              {t('m.learning.resume')}
            </Label>
          </Pressable>
        </View>
        {resume.error ? <Notice tone="error">{errorMessage(t, resume.error)}</Notice> : null}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  // Figma 150:1616: the tabs 40 under the bar, the card 14 under the tabs.
  tabs: { marginTop: 40 },
  continue: {
    marginTop: 14,
    gap: 8,
    padding: 11,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: homeColors.nextEdge,
    backgroundColor: homeColors.nextPanel,
  },
  pill: { alignSelf: 'flex-start', height: 25, paddingHorizontal: 7, borderRadius: 10, justifyContent: 'center', backgroundColor: homeColors.shortcutAmber },
  continueBody: { gap: 9 },
  track: { height: 6, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.border },
  fill: { height: 6, borderRadius: 20, backgroundColor: identityColors.progressGold },
  continueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resume: { minWidth: 79, height: 41, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  // Figma 67:3357: "All courses" 24 under the card, the list 24 under it, the offline line 7 under that.
  heading: { marginTop: 24 },
  list: { marginTop: 24, gap: 8 },
  empty: { marginTop: 24, minHeight: 64, justifyContent: 'center', padding: 14, borderRadius: 15, backgroundColor: colors.card },
  offline: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 },
});
