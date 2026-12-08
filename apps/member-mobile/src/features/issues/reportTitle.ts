import { LIMITS } from './labels';

/**
 * Figma's H07 has no title box, but every case needs a short title for the team's lists: it is the
 * description's first sentence, cut on a word near the API's 120-character limit. The description
 * is at least 20 characters, so the title always meets the 5-character minimum.
 */
export function reportTitle(description: string): string {
  const text = description.trim().replace(/\s+/g, ' ');
  const sentence = (text.split(/(?<=[.!?])\s/)[0] ?? text).replace(/[.!?]+$/, '');
  const short = sentence.length >= LIMITS.titleMin ? sentence : text;
  if (short.length <= LIMITS.titleMax) return capitalise(short);
  const cut = short.slice(0, LIMITS.titleMax - 1);
  const space = cut.lastIndexOf(' ');
  return capitalise(`${space > LIMITS.titleMax / 2 ? cut.slice(0, space) : cut}…`);
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
