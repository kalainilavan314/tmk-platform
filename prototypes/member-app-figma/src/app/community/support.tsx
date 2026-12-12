import { router } from 'expo-router';
import { BookOpen, ChevronLeft, Clock, Flag, Hand, Phone } from 'lucide-react-native';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, IconButton, Note, Row, Txt, ZigZag } from '@/components/ui';
import { tap } from '@/components/voice';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/**
 * M11 Community Support — emergency numbers first (BRD AST).
 * Help never depends on membership, donations or political support.
 */
export default function Support() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const numbers = [
    { n: '119', label: t('support.police') },
    { n: '1990', label: t('support.ambulance') },
    { n: '117', label: t('support.disaster') },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ backgroundColor: colors.primary, paddingTop: Math.max(insets.top, 24) + 8, paddingHorizontal: 30, paddingBottom: 10, gap: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconButton icon={ChevronLeft} label={t('common.back')} tone="glass" onPress={() => router.back()} />
            <Txt v="title" color={colors.white} style={{ flex: 1 }} accessibilityRole="header">
              {t('support.title')}
            </Txt>
          </View>
          <Txt size={18} weight="medium" color={colors.white}>
            {t('support.intro')}
          </Txt>
        </View>
        <ZigZag height={28} base={colors.canvas} />
        <View style={{ paddingHorizontal: 30, paddingTop: 20, gap: 16 }}>
          <View style={{ backgroundColor: colors.pink, borderRadius: 12, borderWidth: 1.5, borderColor: '#FAACAF', padding: 8, gap: 10 }}>
            <Txt v="bodyBold" color={colors.primaryDark}>
              {t('support.emergency')}
            </Txt>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {numbers.map((x) => (
                <View key={x.n} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${x.label} ${x.n}`}
                    onPress={() => {
                      tap();
                      Linking.openURL(`tel:${x.n}`);
                    }}
                    style={({ pressed }) => ({ alignSelf: 'stretch', height: 48, borderRadius: 10, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.85 : 1 })}>
                    <Phone size={18} color={colors.white} />
                    <Txt v="bodyBold" color={colors.white}>
                      {x.n}
                    </Txt>
                  </Pressable>
                  <Txt v="small" color={colors.muted} align="center">
                    {x.label}
                  </Txt>
                </View>
              ))}
            </View>
          </View>
          <Card>
            <Row icon={Hand} tint="green" title={t('support.request')} sub={t('support.requestSub')} onPress={() => router.push('/community/soon?k=request')} />
            <Row icon={Clock} tint="blue" title={t('support.cases')} sub={t('support.casesSub')} onPress={() => router.push('/community/soon?k=cases')} />
            <Row icon={BookOpen} tint="amber" title={t('support.guide')} onPress={() => router.push('/community/soon?k=welfare')} />
            <Row icon={Flag} tint="grey" title={t('support.complaint')} onPress={() => router.push('/community/soon?k=complaint')} last />
          </Card>
          <Note>{t('support.note')}</Note>
        </View>
      </ScrollView>
    </View>
  );
}
