import { LinearGradient } from 'expo-linear-gradient';
import { Image, View } from 'react-native';
import { figmaStyles } from '@my-people/mobile-ui';

/**
 * The soft photographic page: a blurred lake-and-palmyra photo under a dark veil (the dark glass
 * theme, 29 November 2026), so charcoal cards and light text stay easy to read. Only Home, Events and Gallery use it; forms, identity,
 * staff and settings screens keep the plain page (owner's choice of the design, 18 November 2026).
 */
export function PhotoBackdrop() {
  return (
    <View style={styles.fill} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Image
        source={require('../../assets/backgrounds/lake-soft.jpg')}
        style={styles.fill}
        resizeMode="cover"
        accessible={false}
        importantForAccessibility="no"
      />
      <LinearGradient
        colors={['rgba(8, 13, 17, 0.78)', 'rgba(8, 13, 17, 0.84)', 'rgba(8, 13, 17, 0.96)']}
        locations={[0, 0.35, 1]}
        style={styles.fill}
      />
    </View>
  );
}

const styles = figmaStyles({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' },
});
