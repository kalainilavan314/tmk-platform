import { router } from 'expo-router';
import { Award, Download, FileBadge, QrCode, Share2, WifiOff, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';

import { MemberCard } from '@/components/MemberCard';
import { CardUnavailable } from '@/components/CardUnavailable';
import { Button, Header, IconButton, Screen, Txt } from '@/components/ui';
import { useApp } from '@/store/app';
import { tap } from '@/components/voice';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** C01 My member card (and C03 offline state). */
export default function CardTab() {
  const { t } = useT();
  const [offline, setOffline] = useState(false);
  const membershipActive = useApp((s) => s.membershipActive);
  // C06: the card is shown only when identity is verified and membership is active.
  if (!membershipActive) return <CardUnavailable tabbed />;

  const actions: { label: string; icon: LucideIcon; bg: string; fg: string; go: () => void }[] = [
    { label: t('card.wallet'), icon: QrCode, bg: colors.primary, fg: colors.white, go: () => router.push('/card/wallet') },
    { label: t('card.pdf'), icon: Download, bg: colors.amberBg, fg: colors.amberText, go: () => router.push('/card/wallet') },
    { label: t('card.progress'), icon: Award, bg: colors.greenBg, fg: colors.green, go: () => router.push('/card/progress') },
    { label: t('card.certificates'), icon: FileBadge, bg: colors.blueBg, fg: colors.blueDark, go: () => router.push('/community/soon?k=certificates') },
  ];

  return (
    <Screen
      tabbed
      padTop={offline ? 48 : 72}
      header={
        <Header
          large
          title={t('card.title')}
          voice={t('voice.card')}
          right={
            offline ? (
              <Pressable onPress={() => setOffline(false)} accessibilityRole="button" style={{ alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: colors.amberBg, borderRadius: 10, paddingHorizontal: 12, height: 28 }}>
                <WifiOff size={14} color={colors.amberText} />
                <Txt v="smallSemi" color={colors.amberText}>
                  {t('card.offline')}
                </Txt>
              </Pressable>
            ) : (
              <IconButton
                icon={Share2}
                label={t('common.share')}
                onPress={() => Share.share({ message: `${t('appName')} · ${me.name.en} · ${me.memberId}` })}
              />
            )
          }
        />
      }>
      {offline && (
        <View style={{ backgroundColor: colors.amberBg, borderRadius: 12, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <WifiOff size={20} color={colors.amberText} />
          <Txt v="small" color={colors.amberText} style={{ flex: 1 }}>
            <Txt v="smallBold" color={colors.amberText}>
              {t('card.savedCopy')}
            </Txt>{' '}
            {t('card.lastSynced', { time: '9:12 AM' })}
          </Txt>
        </View>
      )}
      <Pressable onLongPress={() => setOffline((o) => !o)} accessibilityHint="Long press to preview the offline card">
        <MemberCard variant={offline ? 'offline' : 'active'} cachedAt="30 Nov, 9:12 AM" />
      </Pressable>

      {offline ? (
        <>
          <Button kind="muted" icon={QrCode} label={t('card.codeNeedsConnection')} disabled />
          <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 14 }}>
            <Txt v="small" color={colors.text}>
              {t('card.offlineNote')}
            </Txt>
          </View>
          <Button kind="secondary" label={t('card.tryToSync')} onPress={() => setOffline(false)} />
        </>
      ) : (
        <>
          <Button icon={QrCode} label={t('card.showCode')} onPress={() => router.push('/card/secure')} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {actions.map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={() => {
                  tap();
                  a.go();
                }}
                style={({ pressed }) => ({ alignItems: 'center', gap: 10, width: 86, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ width: 55, height: 52, borderRadius: 15, backgroundColor: a.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <a.icon size={26} color={a.fg} />
                </View>
                <Txt v="smallBold" align="center" numberOfLines={2}>
                  {a.label}
                </Txt>
              </Pressable>
            ))}
          </View>
          <Txt v="small" color={colors.muted} align="center">
            {t('common.syncedJustNow')}
          </Txt>
        </>
      )}
    </Screen>
  );
}
