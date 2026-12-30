'use client';

import { MemberProfileSettings } from './MemberProfileSettings';
import { useSitePreferences } from './SitePreferencesProvider';

export function MemberProfileMenuSection() {
  const { preferences } = useSitePreferences();
  return <MemberProfileSettings language={preferences.language} />;
}
