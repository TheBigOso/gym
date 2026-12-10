/**
 * Profile, Privacy and terms (GYM-247): opens the Privacy policy and the Terms of use. The text is a DRAFT for
 * Ryan and a lawyer (src/legal/text.ts).
 */

import { Text } from 'react-native';

import { type } from '@/constants/theme';
import { LegalLinks } from '@/legal/legal-links';

import { Card } from './ui';

export function LegalCard() {
  return (
    <Card title="Privacy and terms" testID="card-legal">
      <Text style={type.small}>What the app keeps about you and why, how to delete it, and the rules for using the app.</Text>
      <LegalLinks from="profile" testID="profile-legal" />
    </Card>
  );
}
