import { Clock, Download, FileText } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Button, Card, Header, Row, Screen, SectionLabel, ToggleRow, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors } from '@/theme/tokens';

/** P06 Privacy and account — sharing choices, retention, data copy, closure request. */
export default function Privacy() {
  const { t } = useT();
  const prefs = useApp((s) => s.prefs);
  const setPref = useApp((s) => s.setPref);
  const [sent, setSent] = useState(false);

  const close = () => {
    if (Platform.OS === 'web') return setSent(true);
    Alert.alert(t('privacy.closeTitle'), t('privacy.closeConfirm'), [
      { text: t('common.close'), style: 'cancel' },
      { text: t('privacy.closeButton'), style: 'destructive', onPress: () => setSent(true) },
    ]);
  };

  return (
    <Screen padTop={40} header={<Header back title={t('privacy.title')} />}>
      <SectionLabel>{t('privacy.notifications')}</SectionLabel>
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('privacy.volunteer')} sub={t('privacy.volunteerSub')} value={prefs.volunteerContact} onChange={(v) => setPref('volunteerContact', v)} />
        <ToggleRow title={t('privacy.photos')} sub={t('privacy.photosSub')} value={prefs.eventPhotos} onChange={(v) => setPref('eventPhotos', v)} />
        <ToggleRow title={t('privacy.survey')} sub={t('privacy.surveySub')} value={prefs.surveyAnswers} onChange={(v) => setPref('surveyAnswers', v)} last />
      </Card>
      <SectionLabel>{t('privacy.keep')}</SectionLabel>
      <Card>
        <Row icon={Clock} tint="grey" title={t('privacy.retention')} sub={t('privacy.retentionSub')} onPress={() => {}} />
        <Row icon={Download} tint="grey" title={t('privacy.copy')} onPress={() => {}} />
        <Row icon={FileText} tint="grey" title={t('privacy.notice')} onPress={() => {}} last />
      </Card>
      <View style={{ backgroundColor: colors.pinkSoft, borderRadius: 14.5, borderWidth: 1.5, borderColor: '#FAACAF', padding: 10, gap: 10 }}>
        <Txt v="bodyBold" color={colors.textStrong}>
          {t('privacy.closeTitle')}
        </Txt>
        <Txt v="small" color={colors.muted}>
          {t('privacy.closeBody')}
        </Txt>
        <Button kind="secondary" label={sent ? t('privacy.requestSent') : t('privacy.closeButton')} onPress={close} disabled={sent} />
      </View>
    </Screen>
  );
}
