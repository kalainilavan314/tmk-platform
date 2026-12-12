import { Image } from 'expo-image';
import { Download, Share2 } from 'lucide-react-native';
import { Pressable, Share, View } from 'react-native';

import { emblem, QR } from '@/components/MemberCard';
import { Button, Card, Header, Pill, Screen, ToggleRow, Txt } from '@/components/ui';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors } from '@/theme/tokens';

/** C04 Wallet and share — public fields only; no NIC, phone or address. */
export default function Wallet() {
  const { t, l } = useT();
  const prefs = useApp((s) => s.prefs);
  const setPref = useApp((s) => s.setPref);
  const shownName = prefs.showFirstName ? me.name.en.split(' ')[0] : me.memberId;

  return (
    <Screen
      padTop={40}
      header={<Header back title={t('card.walletTitle')} />}
      footer={
        <>
          <Button icon={Share2} label={t('card.sharePublic')} onPress={() => Share.share({ message: `${t('appName')} · ${shownName} · ${t('card.verifiedMember')}` })} />
          <Button kind="link" icon={Download} label={t('card.downloadPdf')} />
        </>
      }>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt v="bodyBold">{t('card.addToWallet')}</Txt>
        <Pill label={t('common.comingLater')} tint="grey" />
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: -4 }}>
        {[t('card.appleWallet'), t('card.googleWallet')].map((w) => (
          <Pressable key={w} disabled accessibilityState={{ disabled: true }} style={{ flex: 1, height: 50, borderRadius: 10, backgroundColor: colors.segment, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="section">{w}</Txt>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt v="bodyBold">{t('card.publicPreview')}</Txt>
        <Txt v="small" color={colors.muted}>
          {t('card.whatOthersSee')}
        </Txt>
      </View>
      <View style={{ backgroundColor: colors.amberSoft, borderRadius: 15, borderWidth: 2, borderColor: colors.goldLight, padding: 18, alignItems: 'center', gap: 6, marginTop: -4 }}>
        <Image source={emblem} style={{ width: 84, height: 84 }} contentFit="contain" />
        <Txt v="title" align="center">
          {shownName}
        </Txt>
        <Pill label={t('card.verifiedMember')} icon />
        {prefs.showDistrict && (
          <Txt v="small" color={colors.muted}>
            {l(me.area)}
          </Txt>
        )}
        <View style={{ marginVertical: 6 }}>
          <QR value={`MP-PUBLIC:${me.memberId}`} size={70} />
        </View>
        <Txt v="small" color={colors.muted} align="center">
          {t('card.noPrivate')}
        </Txt>
      </View>
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('card.showFirstName')} value={prefs.showFirstName} onChange={(v) => setPref('showFirstName', v)} />
        <ToggleRow title={t('card.showDistrict')} value={prefs.showDistrict} onChange={(v) => setPref('showDistrict', v)} last />
      </Card>
    </Screen>
  );
}
