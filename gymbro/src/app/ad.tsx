import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Placeholder, PlaceholderButton } from '@/shell/placeholder';
import { href, screens } from '@/shell/routes';

export default function Screen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Placeholder screen="ad">
        <PlaceholderButton
          label="Continue to Home"
          testID="ad-continue"
          primary
          onPress={() => router.replace(href(screens.home.path))}
        />
      </Placeholder>
    </View>
  );
}
