import type { ElectionOfficialLinks } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { useLocalized } from '@my-people/mobile-ui';

import { Label, Pill } from '@/features/identity/parts';
import { SettingsCard } from '@/features/profile/parts';

import { openOfficialLink } from './openOfficialLink';

/**
 * FR-ELX-002, 003: the Election Commission's own services as M29's rows, opened in the browser. The
 * app collects no voter-registration data and has no polling-station locator of its own until an
 * authorised dataset exists (OD-37); the Commission's site shows the polling station instead.
 */
export function OfficialLinks({ links }: { links: ElectionOfficialLinks }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const iconOf = (key: string) => {
    if (key === 'polling_station') return 'location-outline' as const;
    if (key === 'voter_registration') return 'search-outline' as const;
    return 'document-text-outline' as const;
  };
  return (
    <>
      <Pill tone="grey" label={localized(links.labelEn, links.labelTa)} />
      <SettingsCard
        rows={links.links.map((link) => ({
          title: localized(link.labelEn, link.labelTa),
          detail: localized(link.descriptionEn, link.descriptionTa),
          icon: iconOf(link.key),
          tile: { background: identityColors.infoPanel, color: identityColors.infoText },
          onPress: () => openOfficialLink(t, link.url),
        }))}
      />
      {!links.pollingStationLocator ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.election.locatorHidden')}
        </Label>
      ) : null}
    </>
  );
}
