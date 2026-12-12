import { router, useLocalSearchParams } from 'expo-router';
import { Flag, Share2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton, Txt } from '@/components/ui';
import { albumDetail, albums } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/**
 * G03 Photo viewer. BRD GAL: no download and no face tagging, so the
 * download icon from the Figma frame is left out; removal request answered in 24 h.
 */
export default function Photo() {
  const { album, i } = useLocalSearchParams<{ album: string; i: string }>();
  const insets = useSafeAreaInsets();
  const { t, l } = useT();
  const [sent, setSent] = useState(false);
  const a = albums.find((x) => x.id === album) ?? albums[1];

  const remove = () => {
    if (Platform.OS === 'web') setSent(true);
    else Alert.alert(t('gallery.requestRemoval'), t('gallery.removalHint'), [{ text: t('common.close'), style: 'cancel' }, { text: t('gallery.requestRemoval'), onPress: () => setSent(true) }]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cameraBg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 30, paddingTop: Math.max(insets.top, 24) + 4, paddingBottom: 20 }}>
        <IconButton icon={X} label={t('common.close')} tone="dark" onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt v="title" color={colors.white}>
            {t('gallery.of', { i: i ?? 7, n: a.count })}
          </Txt>
          <Txt v="small" color={colors.white}>
            {l(a.title)}
          </Txt>
        </View>
        <View style={{ width: 45 }} />
      </View>
      <View style={{ flex: 1, backgroundColor: colors.white, maxHeight: 342 }} accessibilityLabel={l(albumDetail.caption)} />
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 30, paddingBottom: Math.max(insets.bottom, 16) + 16, gap: 10 }}>
        <Txt v="bodyBold" color={colors.white}>
          {l(albumDetail.caption)}
        </Txt>
        <Txt v="small" color={colors.white}>
          {l(albumDetail.credit)}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
          <Button kind="muted" icon={Share2} label={t('common.share')} style={{ backgroundColor: colors.cameraButton, flex: 0.8 }} onPress={() => Share.share({ message: `${l(a.title)} · ${t('appName')}` })} />
          <Button kind="muted" icon={Flag} label={sent ? t('privacy.requestSent') : t('gallery.requestRemoval')} style={{ backgroundColor: colors.cameraButton, flex: 1.2 }} onPress={remove} disabled={sent} />
        </View>
        <Txt v="small" color={colors.white} align="center" accessibilityLiveRegion="polite">
          {sent ? t('gallery.removalSent') : t('gallery.removalHint')}
        </Txt>
      </View>
    </View>
  );
}
