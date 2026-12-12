import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronRight, Share2, ShieldCheck } from 'lucide-react-native';
import { Pressable, Share, View } from 'react-native';

import { emblem } from '@/components/MemberCard';
import { Card, Header, IconButton, Screen, Txt } from '@/components/ui';
import { albumDetail, albums } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** G02 Album detail — context, publisher and linked event, photo grid. */
export default function Album() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, l } = useT();
  const a = albums.find((x) => x.id === id) ?? albums[1];
  const shown = 9;
  return (
    <Screen
      padTop={28}
      header={
        <Header
          back
          title={l(a.title)}
          subtitle={`${t('gallery.photos', { n: a.count })} · ${l(albumDetail.date)}`}
          right={<IconButton icon={Share2} label={t('common.share')} onPress={() => Share.share({ message: l(a.title) })} />}
        />
      }>
      <Txt v="small" color={colors.text}>
        {l(albumDetail.description)}
      </Txt>
      <Card style={{ paddingHorizontal: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <Image source={emblem} style={{ width: 39, height: 39 }} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Txt v="body">{t('gallery.mediaTeam')}</Txt>
            <Txt v="small" color={colors.muted}>
              {t('gallery.publisher')}
            </Txt>
          </View>
          <ShieldCheck size={22} color={colors.green} />
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/events/village-meeting')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
          <View style={{ width: 39, height: 38, borderRadius: 10, backgroundColor: colors.pinkIcon, alignItems: 'center', justifyContent: 'center' }}>
            <CalendarDays size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="body">{l(a.title)}</Txt>
            <Txt v="small" color={colors.muted}>
              {t('gallery.linkedEvent')}
            </Txt>
          </View>
          <ChevronRight size={22} color={colors.textStrong} />
        </Pressable>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {Array.from({ length: shown }).map((_, i) => {
          const more = i === shown - 1 && a.count > shown;
          return (
            <Pressable
              key={i}
              accessibilityRole="imagebutton"
              accessibilityLabel={more ? `+${a.count - shown + 1}` : t('gallery.of', { i: i + 1, n: a.count })}
              onPress={() => router.push(`/gallery/photo?album=${a.id}&i=${i + 1}`)}
              style={{ width: '31%', aspectRatio: 1.17, borderRadius: 10, backgroundColor: more ? '#9E8589' : colors.pinkStrong, alignItems: 'center', justifyContent: 'center' }}>
              {more && (
                <Txt v="bodyBold" color={colors.white}>
                  +{a.count - shown + 1}
                </Txt>
              )}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
