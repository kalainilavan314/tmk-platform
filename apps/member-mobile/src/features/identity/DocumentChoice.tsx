import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityRoute } from '@my-people/api-client';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors, tints } from '@my-people/design-tokens/mobile';
import { Button, Notice, useApiAction, useApiQuery, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { Card, Divider, IconRow, IconTile, Label, Pill, TextAction, TickRow } from './parts';

type Props = {
  /** The document the account was opened with; the review checks the number given at sign-up. */
  route: IdentityRoute;
  /** Consent was given on an earlier visit. */
  consented: boolean;
  onBack: () => void;
  onContinue: () => void;
  onHelp: () => void;
};

/** One document card: icon, name and line, and the round choice mark on the right. */
function DocumentCard({ chosen, icon, iconTile, name, detail, badge }: { chosen: boolean; icon: 'card-outline' | 'globe-outline'; iconTile: { background: string; icon: string }; name: string; detail: string; badge?: string }) {
  return (
    <View
      style={[styles.document, chosen ? styles.documentChosen : styles.documentOther]}
      accessible
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen, disabled: !chosen }}
      accessibilityLabel={`${name}. ${detail}`}>
      <View style={styles.documentRow}>
        <IconTile icon={icon} background={iconTile.background} color={iconTile.icon} size={24} />
        <View style={styles.flex}>
          <Label size={15} weight={700} color={colors.textSecondary}>
            {name}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        </View>
        <Ionicons name={chosen ? 'radio-button-on' : 'radio-button-off'} size={px(chosen ? 26 : 22)} color={chosen ? colors.primary : colors.textMuted} accessible={false} />
      </View>
      {badge ? <Pill tone="amber" label={badge} /> : null}
    </View>
  );
}

/**
 * A04 "Which document will you use?": the account's document is chosen (a NIC account is checked
 * against its NIC number, a passport account against its passport), how the photos are used, and
 * the consent to identity review that must come before any upload (BR-008). The full list of what is
 * kept, why and for how long opens from "What we keep and why".
 */
export function DocumentChoice({ route, consented, onBack, onContinue, onHelp }: Props) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [agreed, setAgreed] = useState(consented);
  const [showData, setShowData] = useState(false);
  const notice = useApiQuery(async () => (showData ? api().getIdentityDataNotice() : []), [showData]);
  const consent = useApiAction(async () => {
    if (!consented) {
      const versions = await api().getNotices();
      await api().giveIdentityConsent(versions.identityReview);
    }
    onContinue();
  });
  const nic = route === 'nic';

  return (
    <StepScreen
      title={t('m.verify.documentTitle')}
      subtitle={t('m.verify.stepIdentity', { step: 2 })}
      steps={4}
      current={2}
      gap={28}
      onBack={onBack}
      footer={
        <Button
          label={nic ? t('m.verify.continueNic') : t('m.verify.continuePassport')}
          busy={consent.busy}
          busyLabel={t('m.common.sending')}
          disabled={!agreed}
          onPress={() => void consent.run()}
        />
      }>
      <View style={styles.body}>
        <Label size={26} weight={700} header>
          {t('m.verify.whichDocument')}
        </Label>
        <DocumentCard
          chosen={nic}
          icon="card-outline"
          iconTile={tints.brand}
          name={t('m.verify.nicName')}
          detail={nic ? t('m.verify.nicDetail') : t('m.verify.notYourDocument')}
          badge={nic ? t('m.verify.recommended') : undefined}
        />
        <DocumentCard
          chosen={!nic}
          icon="globe-outline"
          iconTile={{ background: identityColors.passportTile, icon: identityColors.infoText }}
          name={t('m.verify.passportName')}
          detail={nic ? t('m.verify.notYourDocument') : t('m.verify.passportDetail')}
        />
        <Card style={styles.uses}>
          <Label size={16} weight={700}>
            {t('m.verify.usesTitle')}
          </Label>
          <IconRow
            tile={<IconTile icon="people-outline" background={colors.surfaceVariant} color={colors.textSecondary} />}
            title={t('m.verify.usesReviewers')}
            detail={t('m.verify.usesReviewersDetail')}
          />
          <IconRow
            tile={<IconTile icon="lock-closed-outline" background={colors.surfaceVariant} color={colors.textSecondary} size={18} />}
            title={t('m.verify.usesEncrypted')}
            detail={t('m.verify.usesEncryptedDetail')}
          />
          {showData ? (
            <QueryView query={notice}>
              {(items) =>
                items.map((item) => (
                  <View key={item.dataEn} style={styles.dataItem}>
                    <Divider />
                    <Label size={15} weight={700}>
                      {localized(item.dataEn, item.dataTa)}
                    </Label>
                    <Label size={13} color={colors.textSecondary}>
                      {localized(item.purposeEn, item.purposeTa)}
                    </Label>
                    <Label size={13} color={colors.textMuted}>
                      {localized(item.retentionEn, item.retentionTa)}
                    </Label>
                  </View>
                ))
              }
            </QueryView>
          ) : null}
          <TextAction label={showData ? t('m.verify.hideWhatWeKeep') : t('m.verify.whatWeKeep')} size={13} onPress={() => setShowData(!showData)} />
        </Card>
      </View>
      <View style={styles.consent}>
        <TickRow checked={agreed} onChange={setAgreed} disabled={consented} label={t('m.verify.consentLine')} />
        <View style={styles.helpRow}>
          <TextAction label={t('m.verify.needHelp')} size={13} align="right" onPress={onHelp} />
        </View>
      </View>
      {consent.error ? <Notice tone="error">{errorMessage(t, consent.error)}</Notice> : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  body: { gap: 26 },
  document: { backgroundColor: colors.card, borderRadius: 15, padding: 10, gap: 12, minHeight: 68, justifyContent: 'center' },
  documentChosen: { borderWidth: 2, borderColor: colors.primary },
  documentOther: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, opacity: 0.7 },
  documentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  uses: { borderColor: identityColors.cardEdgeStrong, padding: 20, gap: 11 },
  dataItem: { gap: 2 },
  consent: { gap: 6, marginTop: -6 },
  helpRow: { alignItems: 'flex-end' },
});
