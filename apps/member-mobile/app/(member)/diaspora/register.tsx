import type { DiasporaMe, DiasporaOptions, DiasporaTopic } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction, useApiQuery, useLocalized } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { RedHeader } from '@/components/RedHeader';
import { zoneCity } from '@/features/diaspora/labels';
import { Label, Panel, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaSelect } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Loaded = { options: DiasporaOptions; me: DiasporaMe };

/**
 * M46 registration (FR-DSP-001): country of residence, time zone, what to be told about and the
 * skills the supporter could offer remotely, kept with their consent until they withdraw. It does
 * not verify identity, make anyone a member, or open any way to contribute (BR-147).
 */
export default function DiasporaRegisterScreen() {
  const { t } = useTranslation();
  const loaded = useApiQuery<Loaded>(async () => {
    const [options, me] = await Promise.all([api().getDiasporaOptions(), api().getMyDiaspora()]);
    return { options, me };
  }, []);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/diaspora'));
  if (loaded.data) return <RegisterForm options={loaded.data.options} me={loaded.data.me} onBack={back} />;
  return (
    <View style={styles.page}>
      <RedHeader title={t('m.diaspora.supporterTitle')} subtitle={t('m.diaspora.supporterLine')} onBack={back} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
        <FeatureQueryView feature="diaspora" query={loaded}>
          {() => null}
        </FeatureQueryView>
      </ScrollView>
    </View>
  );
}

function RegisterForm({ options, me, onBack }: { options: DiasporaOptions; me: DiasporaMe; onBack: () => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const current = me.supporter;
  const [country, setCountry] = useState<string | null>(current?.countryCode ?? null);
  const [zone, setZone] = useState<string | null>(current?.timeZone ?? null);
  const [topics, setTopics] = useState<DiasporaTopic[]>(current?.contactTopics ?? []);
  const [skills, setSkills] = useState<string[]>(current?.skills ?? []);
  const [consent, setConsent] = useState(current !== null && current !== undefined);
  const [showErrors, setShowErrors] = useState(false);
  const zones = options.countries.find((entry) => entry.code === country)?.timeZones ?? [];
  const save = useApiAction(async () => {
    if (!country || !zone) return;
    await api().saveMyDiaspora({ countryCode: country, timeZone: zone, contactTopics: topics, skills, consent });
    onBack();
  });

  const toggle = <T extends string>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const countryName = (code: string) => t(`m.diaspora.country_${code}`, { defaultValue: code });

  return (
    <View style={styles.page}>
      <RedHeader title={t('m.diaspora.supporterTitle')} subtitle={t('m.diaspora.supporterLine')} onBack={onBack} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Label size={13} color={colors.textMuted}>
          {t('m.diaspora.registerIntro')}
        </Label>
        <FigmaSelect
          label={t('m.diaspora.country')}
          placeholder={t('m.diaspora.chooseCountry')}
          selected={country}
          onSelect={(code) => {
            setCountry(code);
            const first = options.countries.find((entry) => entry.code === code)?.timeZones ?? [];
            setZone(first.length === 1 ? first[0] : null);
          }}
          error={showErrors && !country ? t('m.diaspora.chooseCountry') : null}
          options={options.countries
            .map((entry) => ({ key: entry.code, label: countryName(entry.code) }))
            .sort((a, b) => a.label.localeCompare(b.label))}
        />
        <Label size={13} color={colors.textMuted}>
          {t('m.diaspora.countryMissing')}
        </Label>

        <Label size={15} weight={700} header>
          {t('m.diaspora.contactTitle')}
        </Label>
        <View style={styles.chips}>
          {options.topics.map((topic) => (
            <FilterChip
              key={topic}
              multiple
              label={t(`m.diaspora.topic_${topic}`)}
              selected={topics.includes(topic)}
              onPress={() => setTopics(toggle(topics, topic))}
            />
          ))}
        </View>
        <Label size={13} color={colors.textMuted}>
          {t('m.diaspora.contactHint')}
        </Label>

        <Label size={15} weight={700} header>
          {t('m.diaspora.skillsTitle')}
        </Label>
        <View style={styles.chips}>
          {options.skills.map((skill) => (
            <FilterChip
              key={skill.key}
              multiple
              label={localized(skill.nameEn, skill.nameTa)}
              selected={skills.includes(skill.key)}
              onPress={() => setSkills(toggle(skills, skill.key))}
            />
          ))}
        </View>
        <Label size={13} color={colors.textMuted}>
          {t('m.diaspora.skillsHint')}
        </Label>

        {country ? (
          <FigmaSelect
            label={t('m.diaspora.timeZone')}
            placeholder={t('m.diaspora.chooseZone')}
            selected={zone}
            onSelect={setZone}
            error={showErrors && !zone ? t('m.diaspora.chooseZone') : null}
            options={zones.map((name) => ({ key: name, label: zoneCity(name) }))}
          />
        ) : null}

        <Panel tone="amber" icon="information-circle-outline">{`${t('m.diaspora.contributionsOffTitle')}. ${t('m.diaspora.contributionsOffBody')}`}</Panel>
        <TickRow checked={consent} onChange={setConsent} label={t('m.diaspora.consent')} />
        {showErrors && !consent ? (
          <Label size={13} weight={500} color={colors.error}>
            {t('m.diaspora.refusals.consent_required')}
          </Label>
        ) : null}
        {save.error ? <Panel tone="amber">{errorMessage(t, save.error, 'diaspora')}</Panel> : null}
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <RedButton
          label={current ? t('m.diaspora.saveChanges') : t('m.diaspora.saveProfile')}
          busy={save.busy}
          busyLabel={t('m.common.saving')}
          onPress={() => {
            if (!country || !zone || !consent) {
              setShowErrors(true);
              return;
            }
            void save.run();
          }}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  body: { paddingHorizontal: 29, paddingTop: 48, paddingBottom: 40, gap: 16 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 34, paddingBottom: 30, borderTopWidth: 1, borderTopColor: colors.border },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
