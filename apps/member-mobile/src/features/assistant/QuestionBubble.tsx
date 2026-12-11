import type { AssistantMessage } from '@my-people/api-client';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles } from '@my-people/mobile-ui';

import { Label, Panel } from '@/features/identity/parts';

/** M28's red bubble: the member's question as it was kept, with ID numbers, phone numbers and references removed (FR-AIA-009). */
export function QuestionBubble({ message }: { message: AssistantMessage }) {
  const { t } = useTranslation();
  const removed = message.redactions.map((kind) => t(`m.assistant.removed_${kind}`)).join(', ');
  return (
    <View style={styles.wrap}>
      <View style={styles.bubble} accessible accessibilityLabel={`${t('m.assistant.you')}: ${message.body}`}>
        <Label size={15} weight={700} color={colors.onPrimary}>
          {message.body}
        </Label>
      </View>
      {removed ? <Panel tone="amber">{t('m.assistant.removed', { items: removed })}</Panel> : null}
    </View>
  );
}

const styles = figmaStyles({
  wrap: { gap: 8 },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '90%',
    marginRight: -29,
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderTopLeftRadius: 15,
    borderBottomLeftRadius: 15,
    borderTopRightRadius: 15,
    backgroundColor: colors.primary,
  },
});
