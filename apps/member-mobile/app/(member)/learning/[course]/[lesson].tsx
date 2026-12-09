import type { CourseDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, useApiAction, useApiQuery, useLanguage, useLocalized, useMember } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { orderedLessons } from '@/features/learning/lessons';
import { loadCourse, saveCourse } from '@/features/learning/offlineCourse';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

// "Aa" switches between Figma's sizes and a larger reading size.
const BODY = { normal: 13, large: 17 } as const;
const TITLE = { normal: 18, large: 22 } as const;

function toCourse(courseId: string) {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/learning/[course]', params: { course: courseId } });
}

/**
 * H16 Course lesson, exactly as Figma draws it: the course with "Lesson 3 of 6 · 4 min read" and the
 * "Aa" text size, the bar, the cover, the lesson, the gold Remember box with the lesson's key point,
 * "Listen to this lesson" (read aloud by the phone), then Mark as complete and Previous / Next lesson.
 * Only Mark as complete records progress (FR-LRN-002); going back keeps this lesson as the place to
 * resume, as "Save and exit" did (FR-LRN-003; the owner's choice, 9 Dec 2026). Opened lessons stay
 * readable offline.
 */
export default function LessonScreen() {
  const { course: courseId, lesson: lessonId } = useLocalSearchParams<{ course: string; lesson: string }>();
  const member = useMember();
  const course = useApiQuery(() => loadCourse(courseId, member.id), [courseId, member.id]);
  return (
    <FeatureQueryView feature="learning" query={course}>
      {(data) => <LessonBody key={lessonId} course={data} lessonId={lessonId} memberId={member.id} />}
    </FeatureQueryView>
  );
}

function LessonBody({ course: loaded, lessonId, memberId }: { course: CourseDetail; lessonId: string; memberId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  // The course as the server last returned it: completing a lesson answers with the new progress.
  const [course, setCourse] = useState(loaded);
  const [justCompleted, setJustCompleted] = useState(false);
  const [large, setLarge] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => void Speech.stop(), []);

  const complete = useApiAction(async () => {
    const updated = await api().completeLesson(course.id, lessonId);
    setCourse(updated);
    void saveCourse(updated, memberId);
    setJustCompleted(true);
  });

  const lessons = orderedLessons(course);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  const lesson = lessons[index];

  const leave = () => {
    void Speech.stop();
    // Keeps this lesson as the place to resume; a failure (offline) costs only that.
    if (lesson && !course.completedAt) void api().saveAndExitCourse(course.id, lesson.id).catch(() => undefined);
    toCourse(course.id);
  };

  if (!lesson) {
    return (
      <StepScreen title={localized(course.titleEn, course.titleTa)} steps={0} current={0} onBack={() => toCourse(course.id)}>
        <Notice tone="warning">{t('m.learning.lessonMissing')}</Notice>
      </StepScreen>
    );
  }

  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const open = (target: { id: string }) => {
    void Speech.stop();
    router.replace({ pathname: '/learning/[course]/[lesson]', params: { course: course.id, lesson: target.id } });
  };
  const title = localized(lesson.titleEn, lesson.titleTa);
  const body = localized(lesson.bodyEn, lesson.bodyTa);
  const remember = lesson.rememberEn ? localized(lesson.rememberEn, lesson.rememberTa ?? '') : null;
  const size = large ? 'large' : 'normal';

  const listen = () => {
    if (speaking) {
      void Speech.stop();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    Speech.speak([title, body, remember].filter(Boolean).join('. '), {
      language: language === 'ta' ? 'ta-LK' : 'en-GB',
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <StepScreen
      title={localized(course.titleEn, course.titleTa)}
      subtitle={`${t('m.learning.lessonOf', { number: index + 1, total: lessons.length })} · ${t('m.learning.minRead', { count: lesson.minutes })}`}
      steps={lessons.length}
      current={index + 1}
      gap={0}
      onBack={leave}
      action={
        <Pressable
          onPress={() => setLarge((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={large ? t('m.learning.smallerText') : t('m.learning.largerText')}
          accessibilityState={{ selected: large }}
          hitSlop={4}
          style={({ pressed }) => [styles.textSize, (pressed || large) && styles.textSizeOn]}>
          <Label size={17} weight={600} color={identityColors.black}>
            Aa
          </Label>
        </Pressable>
      }
      footer={
        <>
          {lesson.completed ? (
            <Button label={t('m.learning.lessonDone')} icon="checkmark" variant="secondary" disabled onPress={() => undefined} />
          ) : (
            <Button label={t('m.learning.markComplete')} icon="checkmark" busy={complete.busy} onPress={() => void complete.run()} />
          )}
          <View style={styles.pair}>
            <View style={styles.half}>
              {previous ? <PlainButton label={t('m.learning.previous')} onPress={() => open(previous)} /> : null}
            </View>
            <View style={styles.half}>
              {next ? (
                <PlainButton label={t('m.learning.nextLesson')} onPress={() => open(next)} />
              ) : (
                <PlainButton label={t('m.learning.backToCourse')} onPress={leave} />
              )}
            </View>
          </View>
        </>
      }>
      <View style={styles.cover} accessible={false} />
      <View style={styles.text}>
        <Label size={TITLE[size]} weight={700} color={identityColors.black} header>
          {title}
        </Label>
        <Label size={BODY[size]} color={colors.textMuted}>
          {body}
        </Label>
      </View>
      {remember ? (
        <View style={styles.remember}>
          <Label size={15} weight={700} color={colors.textSecondary}>
            {t('m.learning.remember')}
          </Label>
          <Label size={BODY[size]} color={colors.textMuted}>
            {remember}
          </Label>
        </View>
      ) : null}
      <Pressable onPress={listen} accessibilityRole="button" style={({ pressed }) => [styles.listen, pressed && styles.pressed]}>
        <Label size={13} color={colors.primary}>
          {speaking ? t('m.learning.stopListening') : t('m.learning.listen')}
        </Label>
      </Pressable>
      {justCompleted && course.completedAt ? (
        <Notice tone="success" title={t('m.learning.courseCompleteTitle')}>
          {t('m.learning.courseCompleteBody')}
        </Notice>
      ) : null}
      {justCompleted && !course.completedAt ? <Notice tone="success">{t('m.learning.lessonCompleted')}</Notice> : null}
      {complete.error ? <Notice tone="error">{errorMessage(t, complete.error)}</Notice> : null}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  textSize: { width: 45, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  textSizeOn: { backgroundColor: colors.track },
  // Figma 70:81: the cover 17 under the bar, the lesson 19 under it, the Remember box 16 under that.
  cover: { marginTop: 17, height: 160, borderRadius: 15, backgroundColor: identityColors.lessonCover },
  text: { marginTop: 19, gap: 10 },
  remember: {
    marginTop: 16,
    gap: 8,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: homeColors.nextEdge,
    backgroundColor: homeColors.nextPanel,
  },
  listen: { marginTop: 8, alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' },
  // Figma 82:182: Previous and Next lesson side by side, 26 apart.
  pair: { flexDirection: 'row', gap: 26 },
  half: { flex: 1 },
});
