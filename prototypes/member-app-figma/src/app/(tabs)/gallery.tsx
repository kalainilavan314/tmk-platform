import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, Header, IconButton, Pill, Placeholder, Screen, Txt } from '@/components/ui';
import { tap } from '@/components/voice';
import { albums } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** G01 Gallery albums — official, curated albums only (no member uploads, BRD GAL). */
export default function Gallery() {
  const { t, l } = useT();
  const [f, setF] = useState<'all' | 'area' | 'events' | '2026'>('all');
  const [featured, ...rest] = albums;
  const open = (id: string) => {
    tap();
    router.push(`/gallery/${id}`);
  };
  return (
    <Screen tabbed padTop={56} header={<Header large title={t('gallery.title')} voice={t('voice.gallery')} right={<IconButton icon={Search} label={t('events.search')} />} />}>
      <View style={{ flexDirection: 'row', gap: 16, marginBottom: -8 }}>
        <Chip label={t('gallery.all')} selected={f === 'all'} onPress={() => setF('all')} />
        <Chip label={t('gallery.myArea')} selected={f === 'area'} onPress={() => setF('area')} />
        <Chip label={t('gallery.events')} selected={f === 'events'} onPress={() => setF('events')} />
        <Chip label="2026" selected={f === '2026'} onPress={() => setF('2026')} />
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={l(featured.title)} onPress={() => open(featured.id)} style={{ backgroundColor: colors.white, borderRadius: 15, padding: 10, gap: 16 }}>
        <Placeholder height={143}>
          <Pill label={t('gallery.featured', { n: featured.count })} tint="amber" />
        </Placeholder>
        <View>
          <Txt v="bodyBold" color={colors.textBlack}>
            {l(featured.title)}
          </Txt>
          {featured.sub && (
            <Txt v="small" color={colors.muted}>
              {l(featured.sub)}
            </Txt>
          )}
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: -8 }}>
        {rest.map((a) => (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityLabel={`${l(a.title)}, ${t('gallery.photos', { n: a.count })}`}
            onPress={() => open(a.id)}
            style={{ backgroundColor: colors.white, borderRadius: 15, padding: 10, gap: 14, width: '47.5%' }}>
            <Placeholder height={105} />
            <View>
              <Txt v="bodyBold" color={colors.textBlack}>
                {l(a.title)}
              </Txt>
              <Txt v="small" color={colors.muted}>
                {t('gallery.photos', { n: a.count })}
              </Txt>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
