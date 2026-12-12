import Ionicons from '@expo/vector-icons/Ionicons';
import type { OfficialCheck } from '@my-people/api-client';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, monoFontFamily, px } from '@my-people/mobile-ui';

import { Label, Panel } from '@/features/identity/parts';

import { OfficialStatementView } from './OfficialStatementView';

/**
 * FR-AUT-005: what checking a code says. Verified and withdrawn records show the signed statement
 * to compare with; anything else is "No matching official record" and shows nothing as official.
 */
export function CheckResult({ result }: { result: OfficialCheck }) {
  const { t } = useTranslation();
  const code = result.checkCode ? (
    <Label size={13} color={colors.textMuted} style={styles.mono}>
      {t('m.official.codeChecked', { code: result.checkCode })}
    </Label>
  ) : null;

  if (result.status === 'verified' && result.statement) {
    return (
      <>
        <View style={styles.genuine}>
          <Ionicons name="shield-checkmark-outline" size={px(20)} color={colors.success} accessible={false} />
          <View style={styles.flex}>
            <Label size={15} weight={700} header>
              {t('m.official.verifiedTitle')}
            </Label>
            <Label size={13} color={colors.textMuted}>
              {t('m.official.verifiedBody')}
            </Label>
          </View>
        </View>
        {code}
        <OfficialStatementView statement={result.statement} />
      </>
    );
  }
  if (result.status === 'withdrawn' && result.statement) {
    // The statement view itself leads with "Withdrawn", the date and the reason.
    return (
      <>
        {code}
        <OfficialStatementView statement={result.statement} />
      </>
    );
  }
  if (result.problem === 'signature_invalid') {
    return (
      <>
        <Panel tone="amber">{`${t('m.official.signatureInvalidTitle')}. ${t('m.official.signatureInvalidBody')}`}</Panel>
        {code}
      </>
    );
  }
  return (
    <>
      <Panel tone="amber">{`${t('m.official.noMatchTitle')}. ${result.checkCode ? t('m.official.noMatchBody') : t('m.official.noCodeBody')}`}</Panel>
      {code}
    </>
  );
}

const styles = figmaStyles({
  mono: { fontFamily: monoFontFamily },
  flex: { flex: 1, gap: 2 },
  genuine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.success,
    backgroundColor: colors.successBackground,
  },
});
