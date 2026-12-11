import Ionicons from '@expo/vector-icons/Ionicons';
import type { SupportHome } from '@my-people/api-client';
import { Linking, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

type Contact = SupportHome['emergencyContacts'][number];

/**
 * M11's pink "In an emergency, call first" panel: each official number is a red call button with its
 * service under it, three to a row (FR-AST-003). They come before anything else, because an app request
 * is never a substitute for emergency services.
 */
export function EmergencyNumbers({ contacts, lead }: { contacts: Contact[]; lead: string }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <View style={styles.panel}>
      <Label size={15} weight={700} color={colors.primary} header>
        {lead}
      </Label>
      <View style={styles.numbers}>
        {contacts.map((contact) => {
          const name = localized(contact.nameEn, contact.nameTa);
          return (
            <View key={contact.number} style={styles.contact}>
              <Pressable
                onPress={() => void Linking.openURL(`tel:${contact.number.replace(/\s/g, '')}`)}
                accessibilityRole="link"
                accessibilityLabel={t('m.support.callNumber', { name, number: contact.number })}
                style={({ pressed }) => [styles.call, pressed && styles.pressed]}>
                <Ionicons name="call-outline" size={px(18)} color={colors.onPrimary} accessible={false} />
                <Label size={15} weight={700} color={colors.onPrimary}>
                  {contact.number}
                </Label>
              </Pressable>
              <Label size={13} color={colors.textMuted} align="center">
                {name}
              </Label>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  panel: {
    gap: 10,
    paddingHorizontal: 10,
    paddingTop: 14,
    paddingBottom: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.dropZoneSoftEdge,
    backgroundColor: homeColors.updateTile,
  },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  contact: { flexBasis: '28%', flexGrow: 1, gap: 6 },
  call: { height: 41, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  pressed: { opacity: 0.8 },
});
