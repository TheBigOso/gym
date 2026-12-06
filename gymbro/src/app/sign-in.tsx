import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Placeholder, PlaceholderButton } from '@/shell/placeholder';
import { href, screens } from '@/shell/routes';
import { setSession, useSession } from '@/state/session';

export default function Screen() {
  const insets = useSafeAreaInsets();
  const { plan } = useSession();
  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Placeholder screen="signIn">
        <PlaceholderButton
          label="Sign in (placeholder)"
          testID="sign-in"
          primary
          onPress={() => {
            setSession({ signedIn: true });
            // Free sees the daily ad and then Home; Pro goes straight to Home (GYM-97).
            router.replace(href(plan === 'pro' ? screens.home.path : screens.ad.path));
          }}
        />
      </Placeholder>
    </View>
  );
}
