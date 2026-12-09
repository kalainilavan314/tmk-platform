import Ionicons from '@expo/vector-icons/Ionicons';
import type { FundConfig, Place } from '@my-people/api-client';
import * as Crypto from 'expo-crypto';
import { type Href, router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Clipboard, Image, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  BareTextInput,
  Button,
  Checkbox,
  confirmAction,
  fontFamilyFor,
  Notice,
  showMessage,
  useApiAction,
  useApiQuery,
  useLanguage,
  useMember,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Divider, Label } from '@/features/identity/parts';
import { pickImage, type PickedImage } from '@/features/identity/pickImage';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const MIN_LKR = 100;
const MAX_LKR = 1_000_000;
// Figma H17: "max 10 MB"; the finance vault takes photos (JPEG, PNG) only.
const MAX_SLIP_BYTES = 10 * 1024 * 1024;

/**
 * H17 Party fund contribution, exactly as Figma draws it: the district the gift supports, the
 * amount with its quick amounts, TMK's bank account with Copy, an optional bank reference, and the
 * slip, then Submit for finance review. As the owner chose (9 Dec 2026): no transfer date (the server
 * uses today), the reference optional (finance sees "no bank reference"), the two declarations kept,
 * and no card payment. Finance checks each slip against the bank statement before any receipt.
 */
export default function FundScreen() {
  const { t } = useTranslation();
  const config = useApiQuery(() => api().getFundConfig());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));
  const history = (
    <Pressable
      onPress={() => router.push('/profile/activity')}
      accessibilityRole="link"
      accessibilityLabel={t('m.fund.history')}
      style={({ pressed }) => [styles.history, pressed && styles.pressed]}>
      <Label size={13} weight={700} color={identityColors.black}>
        {t('m.fund.history')}
      </Label>
    </Pressable>
  );

  if (!config.data?.intakeAvailable) {
    return (
      <StepScreen title={t('m.fund.contribute')} subtitle={t('m.fund.contributeLine')} steps={0} current={0} onBack={back} action={history}>
        <QueryView query={config}>
          {() => (
            <Notice tone="info" title={t('m.fund.unavailable')}>
              {t('m.fund.unavailableDesc')}
            </Notice>
          )}
        </QueryView>
      </StepScreen>
    );
  }
  return <FundForm config={config.data} onBack={back} history={history} />;
}

function FundForm({ config, onBack, history }: { config: FundConfig; onBack: () => void; history: ReactNode }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const member = useMember();
  const presets = config.amountPresets.map((minor) => Math.round(minor / 100));
  const [district, setDistrict] = useState<string | null>(member.districtCode ?? null);
  const [amountText, setAmountText] = useState(String(presets[1] ?? 1000));
  const [reference, setReference] = useState('');
  const [slip, setSlip] = useState<PickedImage | null>(null);
  const [noPrivilege, setNoPrivilege] = useState(false);
  const [accurate, setAccurate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const intent = useRef<{ fingerprint: string; key: string } | null>(null);

  const amount = parseInt(amountText.replace(/[^\d]/g, ''), 10);
  const amountValid = Number.isInteger(amount) && amount >= MIN_LKR && amount <= MAX_LKR;
  const font = { fontFamily: fontFamilyFor(language, 500) };

  const copy = () => {
    Clipboard.setString(config.accountNumber ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const pick = async () => {
    setProblem(null);
    let result: Awaited<ReturnType<typeof pickImage>>;
    try {
      result = await pickImage('library');
    } catch (error) {
      setProblem(errorMessage(t, error));
      return;
    }
    if ('denied' in result) {
      showMessage(t('m.common.loadFailed'), t('m.verify.cameraDenied'));
      return;
    }
    if ('cancelled' in result) return;
    if (result.image.byteSize > MAX_SLIP_BYTES) {
      setProblem(t('m.fund.slipTooLarge'));
      return;
    }
    setSlip(result.image);
  };

  const submit = useApiAction(async () => {
    setProblem(null);
    if (!amountValid) return setProblem(t('m.fund.errors.invalidAmount'));
    if (!slip) return setProblem(t('m.fund.errors.slipRequired'));
    if (!noPrivilege || !accurate) return setProblem(t('m.fund.errors.declarationsRequired'));
    const yes = await confirmAction({
      title: t('m.fund.confirmTitle'),
      message: t('m.fund.confirmShort', { amount: amount.toLocaleString('en-US') }),
      confirmLabel: t('m.fund.confirmYes'),
      cancelLabel: t('m.fund.confirmCancel'),
    });
    if (!yes) return;
    // The same details reuse the same idempotency key, so a retried submission cannot make a second draft.
    const amountMinor = amount * 100;
    const bankReference = reference.trim() || null;
    const fingerprint = JSON.stringify({ amountMinor, bankReference, district });
    if (intent.current?.fingerprint !== fingerprint) intent.current = { fingerprint, key: Crypto.randomUUID() };
    const draft = await api().createContribution(
      {
        amountMinor,
        bankReference,
        districtCode: district,
        noPrivilegeAcknowledged: noPrivilege,
        informationAccurateAcknowledged: accurate,
        // The second tick says the money is the member's own.
        payingForSelf: accurate,
      },
      intent.current.key,
    );
    await api().uploadContributionSlip(draft.id, slip.body, slip.contentType);
    await api().submitContribution(draft.id);
    router.replace({ pathname: '/fund/receipt/[id]', params: { id: draft.id } } as unknown as Href);
  });

  return (
    <StepScreen
      title={t('m.fund.contribute')}
      subtitle={t('m.fund.contributeLine')}
      steps={0}
      current={0}
      panelTop={47}
      gap={8}
      onBack={onBack}
      action={history}
      footer={<Button label={t('m.fund.submitForReview')} busy={submit.busy} onPress={() => void submit.run()} />}>
      <DistrictChoice value={district} onChange={setDistrict} />

      <View style={styles.field}>
        <Label size={15} weight={700} color={colors.textSecondary}>
          {t('m.fund.amountLkr')}
        </Label>
        <View style={[styles.box, styles.amountBox]}>
          <BareTextInput
            value={amountText}
            onChangeText={(text) => setAmountText(text.replace(/[^\d]/g, ''))}
            label={t('m.fund.amountLkr')}
            keyboardType="number-pad"
            maxLength={7}
            invalid={!amountValid && amountText !== ''}
            style={[styles.input, styles.amountInput, font]}
          />
        </View>
      </View>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.fund.quickAmounts')}>
        {presets.map((preset) => {
          const on = preset === amount;
          return (
            <Pressable
              key={preset}
              onPress={() => setAmountText(String(preset))}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
              <Label size={13} weight={600} color={on ? colors.onPrimary : identityColors.black}>
                {preset.toLocaleString('en-US')}
              </Label>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.transfer}>
        <View style={styles.transferTop}>
          <Label size={13} weight={700} color={identityColors.black} header>
            {t('m.fund.transferTo')}
          </Label>
          <Pressable
            onPress={copy}
            accessibilityRole="button"
            accessibilityLabel={t('m.fund.copyAccount')}
            style={({ pressed }) => [styles.copy, pressed && styles.pressed]}>
            <Label size={13} weight={500} color={identityColors.black}>
              {copied ? t('m.fund.copied') : t('m.fund.copy')}
            </Label>
          </Pressable>
        </View>
        <View style={styles.transferRows}>
          <TransferRow label={t('m.fund.bank')} value={config.bankName ?? ''} />
          <Divider />
          <TransferRow label={t('m.fund.account')} value={config.accountNumber ?? ''} />
        </View>
      </View>

      <View style={[styles.field, styles.afterCard]}>
        <Label size={15} weight={700} color={colors.textSecondary}>
          {t('m.fund.bankReferenceOptional')}
        </Label>
        <View style={styles.box}>
          <BareTextInput
            value={reference}
            onChangeText={setReference}
            label={t('m.fund.bankReferenceOptional')}
            placeholder={t('m.fund.fromSlip')}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            maxLength={120}
            style={[styles.input, font]}
          />
        </View>
      </View>

      <Pressable
        onPress={() => void pick()}
        accessibilityRole="button"
        accessibilityLabel={slip ? t('m.fund.changeSlip') : t('m.fund.uploadSlip')}
        style={({ pressed }) => [styles.upload, pressed && styles.pressed]}>
        {slip ? <Image source={{ uri: slip.previewUri }} style={styles.slip} resizeMode="contain" accessible={false} /> : null}
        <Ionicons name="camera-outline" size={px(22)} color={identityColors.dropZoneEdge} />
        <Label size={13} weight={700} color={identityColors.dropZoneEdge} align="center">
          {slip ? t('m.fund.changeSlip') : t('m.fund.uploadSlip')}
        </Label>
        <Label size={11} weight={500} color={identityColors.dropZoneEdge} align="center">
          {t('m.fund.slipLimits')}
        </Label>
      </Pressable>

      <View style={styles.ticks}>
        <Checkbox label={t('m.fund.noPrivilegeLabel')} checked={noPrivilege} onChange={setNoPrivilege} />
        <Checkbox label={t('m.fund.accurateOwnMoney')} checked={accurate} onChange={setAccurate} />
      </View>
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      {submit.error ? <Notice tone="error">{errorMessage(t, submit.error)}</Notice> : null}
    </StepScreen>
  );
}

function TransferRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.transferRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <Label size={15} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={13} weight={700} color={identityColors.black}>
        {value}
      </Label>
    </View>
  );
}

/** Figma 85:246: the District box with its chevron; pressing it lists the districts under it. */
function DistrictChoice({ value, onChange }: { value: string | null; onChange: (code: string) => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const districts = useApiQuery(() => api().listDistricts());
  const [open, setOpen] = useState(false);
  const name = (place: Place) => (language === 'ta' ? place.nameTa : place.nameEn) ?? place.nameEn ?? place.code;
  const chosen = districts.data?.find((place) => place.code === value);

  return (
    <View style={styles.field}>
      <Label size={15} weight={700} color={colors.textSecondary}>
        {t('m.fund.district')}
      </Label>
      <Pressable
        onPress={() => setOpen((shown) => !shown)}
        accessibilityRole="button"
        accessibilityLabel={`${t('m.fund.district')}: ${chosen ? name(chosen) : t('m.fund.chooseDistrict')}`}
        accessibilityState={{ expanded: open }}
        style={[styles.box, styles.select]}>
        <Label size={13} weight={500} color={chosen ? identityColors.black : colors.textMuted} style={styles.flex}>
          {chosen ? name(chosen) : t('m.fund.chooseDistrict')}
        </Label>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={px(20)} color={identityColors.black} />
      </Pressable>
      {open ? (
        <ScrollView style={styles.options} nestedScrollEnabled>
          {(districts.data ?? []).map((place) => (
            <Pressable
              key={place.code}
              onPress={() => {
                onChange(place.code);
                setOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: place.code === value }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
              <Label size={13} weight={place.code === value ? 700 : 400} color={identityColors.black}>
                {name(place)}
              </Label>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  history: { height: 41, minWidth: 78, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, alignItems: 'center', justifyContent: 'center' },
  // Figma 85:246: label, then the 50 px box 8 under it.
  field: { gap: 8 },
  box: { height: 50, justifyContent: 'center', paddingHorizontal: 11, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  amountBox: { borderColor: colors.primary },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  options: { maxHeight: 240, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  option: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  input: { fontSize: 13, color: identityColors.black, padding: 0 },
  amountInput: { fontSize: 15 },
  // Figma: the quick amounts 13 under the box, 17 apart.
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 17, marginTop: 5 },
  chip: { minWidth: 66, height: 30, paddingHorizontal: 12, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  // Figma 89:126: the gold "Transfer to" card, 35 under the amounts.
  transfer: { marginTop: 27, gap: 10, paddingTop: 14, paddingBottom: 20, paddingHorizontal: 11, borderRadius: 15, borderWidth: 1, borderColor: homeColors.nextEdge, backgroundColor: homeColors.nextPanel },
  transferTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  copy: { height: 24, minWidth: 61, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  transferRows: { gap: 13 },
  transferRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  afterCard: { marginTop: 8 },
  // Figma 91:156: the dashed slip box, 16 under the reference.
  upload: {
    marginTop: 8,
    minHeight: 109,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 11,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.dropZoneEdge,
    backgroundColor: identityColors.dangerPanel,
  },
  slip: { width: '100%', height: 140, borderRadius: 10 },
  ticks: { marginTop: 8, gap: 10 },
});
