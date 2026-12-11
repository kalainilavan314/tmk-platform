import type { Certificate } from '@my-people/api-client';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ElementRef } from 'react';
import { Platform, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, monoFontFamily, useApiQuery } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel, PlainButton, Pill, type PillTone } from '@/features/identity/parts';
import { CertificateDocument } from '@/features/renewal/CertificateDocument';
import { certificateText } from '@/features/renewal/certificateText';
import { saveCertificatePdf } from '@/features/renewal/saveCertificate';
import { api } from '@/lib/api';

/** The widest the certificate is drawn on screen; the PDF picture is made larger from it. */
const MAX_WIDTH = 420;

const STATUS_PILL: Record<Certificate['status'], PillTone> = { valid: 'green', revoked: 'red', superseded: 'grey' };

/**
 * M34: one certificate as a document with its verification QR (FR-RNW-004, BR-137), downloadable
 * as a PDF and shareable as a check link. The shared copy carries only what the certificate says,
 * never an NIC or passport number. A revoked or replaced certificate is shown, but not offered for
 * download: anyone who checks it sees its status.
 */
export default function CertificateScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const mine = useApiQuery(() => api().getMyCertificates(), [id]);
  return (
    <StepScreen
      title={t('m.renewal.certificatesTitle')}
      steps={0}
      current={0}
      panelTop={56}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/renewal/certificates'))}
      onRefresh={mine.reload}
      refreshing={mine.loading && mine.data !== undefined}>
      <FeatureQueryView feature="renewal" query={mine}>
        {(data) => {
          const certificate = data.certificates.find((item) => item.id === id);
          return certificate ? <CertificateView certificate={certificate} /> : <Panel tone="amber">{t('m.renewal.notFound')}</Panel>;
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}

function CertificateView({ certificate }: { certificate: Certificate }) {
  const { t } = useTranslation();
  const page = useRef<ElementRef<typeof View>>(null);
  const [width, setWidth] = useState(0);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [outcome, setOutcome] = useState<'saved' | 'failed' | 'copied' | null>(null);
  const [busy, setBusy] = useState(false);
  const text = useMemo(() => certificateText(certificate, t), [certificate, t]);
  const kind = t(`m.renewal.kind_${certificate.kind}`);
  const valid = certificate.status === 'valid';

  const download = async () => {
    if (busy || !size) return;
    setBusy(true);
    setOutcome(null);
    try {
      await saveCertificatePdf(page, size, text, `TMK-${certificate.certificateRef}.pdf`, kind);
      setOutcome('saved');
    } catch {
      setOutcome('failed');
    } finally {
      setBusy(false);
    }
  };

  const shareLink = async () => {
    const url = certificate.verifyUrl ?? '';
    setOutcome(null);
    if (Platform.OS === 'web') {
      await Clipboard.setStringAsync(url);
      setOutcome('copied');
      return;
    }
    await Share.share({ message: t('m.renewal.shareMessage', { kind, ref: certificate.certificateRef, url }) }).catch(() => undefined);
  };

  return (
    <>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Label size={15} weight={700}>
            {kind}
          </Label>
          <Label size={13} color={colors.textMuted} style={styles.mono}>
            {t('m.renewal.scanToVerify', { ref: certificate.certificateRef })}
          </Label>
        </View>
        <Pill tone={STATUS_PILL[certificate.status]} tick={valid} label={t(`m.renewal.status_${certificate.status}`)} />
      </View>
      {certificate.supersededByRef ? <Panel tone="grey">{t('m.renewal.replacedBy', { ref: certificate.supersededByRef })}</Panel> : null}
      {!valid && certificate.statusReason ? <Panel tone="grey">{t('m.renewal.statusReason', { reason: certificate.statusReason })}</Panel> : null}

      <View style={styles.slot} onLayout={(event) => setWidth(Math.min(event.nativeEvent.layout.width, MAX_WIDTH))}>
        {width > 0 ? (
          <View onLayout={(event) => setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}>
            <CertificateDocument pageRef={page} text={text} width={width} qrLabel={t('m.renewal.doc_check')} />
          </View>
        ) : null}
      </View>

      {valid ? (
        <>
          <View style={styles.buttons}>
            <View style={styles.flex}>
              <PlainButton
                label={busy ? t('m.renewal.downloading') : t('m.renewal.pdf')}
                icon="download-outline"
                color={colors.text}
                onPress={() => void download()}
              />
            </View>
            <View style={styles.flex}>
              <PlainButton label={t('m.renewal.share')} icon="share-social-outline" color={colors.text} onPress={() => void shareLink()} />
            </View>
          </View>
          {outcome === 'saved' ? <Panel tone="info" icon="checkmark-circle-outline">{t('m.renewal.downloaded')}</Panel> : null}
          {outcome === 'failed' ? <Panel tone="amber">{t('m.renewal.downloadFailed')}</Panel> : null}
          {outcome === 'copied' ? <Panel tone="info" icon="checkmark-circle-outline">{t('m.renewal.linkCopied')}</Panel> : null}
        </>
      ) : (
        <Panel tone="amber">{t('m.renewal.notValidNote')}</Panel>
      )}
    </>
  );
}

const styles = figmaStyles({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  mono: { fontFamily: monoFontFamily },
  slot: { width: '100%', alignItems: 'center' },
  buttons: { flexDirection: 'row', gap: 26 },
});
