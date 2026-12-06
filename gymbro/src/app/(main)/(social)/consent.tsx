import { useGoTo } from '@/shell/navigate';
import { PlaceholderButton, SheetPlaceholder } from '@/shell/placeholder';
import { screens } from '@/shell/routes';

/** The only ways forward are the two buttons (GYM-163). */
export default function Screen() {
  const goTo = useGoTo();
  const leave = () => goTo(screens.social.path);
  return (
    <SheetPlaceholder screen="consent" showClose={false}>
      <PlaceholderButton label="Allow contacts" testID="consent-allow" onPress={leave} primary />
      <PlaceholderButton label="Not now" testID="consent-not-now" onPress={leave} />
    </SheetPlaceholder>
  );
}
