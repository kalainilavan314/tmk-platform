import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '@my-people/mobile-ui';

/** M37's round mark: a red blood drop on a soft red disc in a gold ring. */
export function DropMark() {
  return (
    <View style={styles.ring} accessible={false}>
      <Ionicons name="water-outline" size={px(34)} color={colors.primary} />
    </View>
  );
}

const styles = figmaStyles({
  ring: {
    alignSelf: 'center',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: colors.actionGold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: identityColors.dangerPanel,
  },
});
