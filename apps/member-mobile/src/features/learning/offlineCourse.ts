import { ApiError, type CourseDetail } from '@my-people/api-client';

import { api } from '@/lib/api';
import { deviceDraftStorage } from '@/lib/deviceDraft';

// H15 "Lessons you open stay readable offline": each course a member opens is kept on this phone
// (the app's private folder, or localStorage on the web) with the member it belongs to, so someone
// else signing in on the phone never sees it. Only reading works offline; completing a lesson
// still needs the server.

type Saved = { memberId: string; course: CourseDetail };

const storage = (courseId: string) => deviceDraftStorage(`course-${courseId}.json`, `tmk-course-${courseId}`);

/** The course from the server, saved for offline reading; the saved copy when the phone is offline. */
export async function loadCourse(courseId: string, memberId: string | undefined): Promise<CourseDetail> {
  try {
    const course = await api().getCourse(courseId);
    if (memberId) void saveCourse(course, memberId);
    return course;
  } catch (error) {
    // The server answered (the course is gone, or learning is off): never show an old copy then.
    if (error instanceof ApiError || !memberId) throw error;
    const saved = await readSaved(courseId);
    if (saved && saved.memberId === memberId) return saved.course;
    throw error;
  }
}

/** Keeps the newest copy, for example after a lesson was completed. */
export async function saveCourse(course: CourseDetail, memberId: string): Promise<void> {
  const saved: Saved = { memberId, course };
  await storage(course.id).write(JSON.stringify(saved));
}

async function readSaved(courseId: string): Promise<Saved | null> {
  const text = await storage(courseId).read();
  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as Partial<Saved>;
    return typeof parsed.memberId === 'string' && parsed.course ? (parsed as Saved) : null;
  } catch {
    return null;
  }
}
