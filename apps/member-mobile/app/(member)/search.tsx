import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { TextField, figmaStyles, px } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { FEATURE_ICONS, FEATURE_ROUTES } from '@/features/home/features';
import { IconRow, IconTile, Label } from '@/features/identity/parts';

/**
 * H01's search button: finds a service of the app by its name, in English or Tamil. It searches only
 * the list of services, never members or their data; each screen still checks who may open it.
 */
export default function SearchScreen() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const services = useMemo(
    () =>
      Object.keys(FEATURE_ROUTES).map((key) => ({
        key,
        label: t(`m.home.feature_${key}`),
        other: i18n.getFixedT(i18n.language === 'ta' ? 'en' : 'ta')(`m.home.feature_${key}`),
      })),
    [t, i18n],
  );
  const needle = query.trim().toLocaleLowerCase();
  const found = needle
    ? services.filter((service) => service.label.toLocaleLowerCase().includes(needle) || service.other.toLocaleLowerCase().includes(needle))
    : services;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <StepScreen title={t('m.search.title')} subtitle={t('m.search.subtitle')} steps={0} current={0} panelTop={28} gap={12} onBack={back}>
      <TextField label={t('m.search.label')} value={query} onChangeText={setQuery} autoFocus autoCorrect={false} returnKeyType="search" />
      <Label size={13} color={colors.textMuted}>
        {t('m.search.count', { count: found.length })}
      </Label>
      <View style={styles.list} accessibilityRole="list">
        {found.map((service) => (
          <Pressable
            key={service.key}
            onPress={() => {
              const route = FEATURE_ROUTES[service.key];
              if (route) router.push(route);
            }}
            accessibilityRole="link"
            accessibilityLabel={service.label}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <IconRow
              tile={<IconTile icon={FEATURE_ICONS[service.key] ?? 'apps-outline'} background={colors.primaryContainer} color={colors.primary} size={19} />}
              title={service.label}
              right={<Ionicons name="chevron-forward" size={px(18)} color={colors.primary} accessible={false} />}
            />
          </Pressable>
        ))}
      </View>
    </StepScreen>
  );
}

const styles = figmaStyles({
  list: { gap: 10 },
  row: { minHeight: 58, justifyContent: 'center', padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
});
