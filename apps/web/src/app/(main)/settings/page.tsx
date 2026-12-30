import { SettingsPageClient } from '@/components/preferences/SettingsPageClient';

export const metadata = {
  title: 'Settings | Calsiter',
  description: 'Manage your member profile, privacy, appearance, accessibility, and language preferences.',
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}
