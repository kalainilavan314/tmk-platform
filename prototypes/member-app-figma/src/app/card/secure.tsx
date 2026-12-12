import * as ScreenCapture from 'expo-screen-capture';
import { router } from 'expo-router';
import { RefreshCw, TriangleAlert, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { useMaxBrightness } from '@/components/brightness';
import { QR } from '@/components/MemberCard';
import { Button, Header, IconButton, Screen, Txt, useCountdown } from '@/components/ui';
import { tap } from '@/components/voice';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/**
 * C02 Show secure code — full-screen QR that changes every 60 seconds.
 * Production: the token is an HMAC-SHA256 signature issued by the server (BRD CARD);
 * the app never creates its own signature. Screenshots are blocked on this screen.
 */
export default function SecureCode() {
  const { t, l } = useT();
  const [windowId, setWindowId] = useState(() => Math.floor(Date.now() / 60000));
  const next = useCallback(() => setWindowId((w) => w + 1), []);
  const { left, reset } = useCountdown(60, next);
  useMaxBrightness();

  useEffect(() => {
    if (Platform.OS === 'web') return;
    ScreenCapture.preventScreenCaptureAsync('secure-code').catch(() => {});
    return () => {
      ScreenCapture.allowScreenCaptureAsync('secure-code').catch(() => {});
    };
  }, []);

  const token = `MP1.${me.memberId}.${windowId}.demo-signature`;

  return (
    <Screen
      bg={colors.primaryDeep}
      padTop={72}
      header={<Header tone="deep" title={t('card.secureTitle')} subtitle={t('card.secureSub')} right={<IconButton icon={X} label={t('common.close')} tone="glass" onPress={() => router.back()} />} />}
      footer={
        <Button
          kind="gold"
          icon={RefreshCw}
          label={t('card.refresh')}
          onPress={() => {
            tap('success');
            next();
            reset();
          }}
        />
      }>
      <View style={{ backgroundColor: colors.white, borderRadius: 24.5, borderWidth: 1, borderColor: colors.goldLight, padding: 24, alignItems: 'center', gap: 6 }}>
        <QR value={token} size={230} />
        <Txt v="title" color={colors.textBlack} align="center" style={{ marginTop: 18 }}>
          {l(me.name)}
        </Txt>
        <Txt v="small" color={colors.placeholder} align="center">
          {me.memberId} · {t('card.activeMember')}
        </Txt>
        <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: '#D9CBCF', marginTop: 18, overflow: 'hidden' }}>
          <View style={{ width: `${(left / 60) * 100}%`, height: 6, backgroundColor: colors.gold }} />
        </View>
        <Txt v="smallBold" color={colors.textBlack} accessibilityLiveRegion="polite">
          {t('card.newCodeIn', { n: left })}
        </Txt>
      </View>
      <View style={{ backgroundColor: colors.amberBg, borderRadius: 15, minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 10 }}>
        <TriangleAlert size={22} color={colors.amberText} />
        <Txt v="small" color={colors.amberText} style={{ flex: 1 }}>
          {t('card.codeWarning')}
        </Txt>
      </View>
    </Screen>
  );
}
