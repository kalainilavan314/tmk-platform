import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export type CalendarEntry = {
  /** Stable per assignment, so adding it twice updates the same calendar entry. */
  uid: string;
  title: string;
  startsAt: string;
  endsAt: string;
  place: string;
  notes: string;
};

/**
 * H12 "Add to calendar": the assignment as a standard calendar file (.ics) the phone's own calendar
 * opens. It is built on the phone and handed to the share sheet (or downloaded in a browser); nothing
 * is sent to an outside calendar service.
 */
export async function addToCalendar(entry: CalendarEntry, dialogTitle: string): Promise<void> {
  const ics = calendarFile(entry);
  const fileName = 'tmk-volunteering.ics';
  if (Platform.OS === 'web') {
    downloadInBrowser(ics, fileName);
    return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Share sheet unavailable');
  const file = new File(Paths.cache, fileName);
  try {
    file.create({ overwrite: true });
    file.write(ics);
    await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', UTI: 'public.calendar-event', dialogTitle });
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // The system clears its cache too; a leftover copy is not worth failing for.
    }
  }
}

/** RFC 5545: times in UTC, text escaped, lines ending in CRLF. */
export function calendarFile(entry: CalendarEntry): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TMK//Member app//EN',
    'BEGIN:VEVENT',
    `UID:${entry.uid}@tmk.lk`,
    `DTSTAMP:${utcStamp(new Date().toISOString())}`,
    `DTSTART:${utcStamp(entry.startsAt)}`,
    `DTEND:${utcStamp(entry.endsAt)}`,
    `SUMMARY:${escapeText(entry.title)}`,
    `LOCATION:${escapeText(entry.place)}`,
    `DESCRIPTION:${escapeText(entry.notes)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}

function utcStamp(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function downloadInBrowser(ics: string, fileName: string): void {
  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
