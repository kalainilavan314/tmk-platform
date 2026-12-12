import { useCallback } from 'react';

import { useApp, type Lang } from '@/store/app';
import en, { type Dict } from './en';
import ta from './ta';

const dicts: Record<Lang, Dict> = { en, ta };

/** Bilingual value used in data: { en, ta }. */
export type L10n = { en: string; ta: string };

type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];
export type TKey = Paths<Dict>;

function lookup(d: Dict, key: string): string {
  return key.split('.').reduce<any>((o, k) => (o ? o[k] : undefined), d) ?? key;
}

export function format(s: string, vars?: Record<string, string | number>) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** const { t, l, lang } = useT();  t('events.title'), l({en, ta}) */
export function useT() {
  const lang = useApp((s) => s.lang) ?? 'ta';
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => format(lookup(dicts[lang], key), vars),
    [lang],
  );
  const l = useCallback((v: L10n | string) => (typeof v === 'string' ? v : v[lang]), [lang]);
  return { t, l, lang };
}

export const hasTamil = (s: string) => /[஀-௿]/.test(s);
