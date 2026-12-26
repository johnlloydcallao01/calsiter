export const firebaseConfig = {};

export const supabaseConfig = {
  url: process.env.EXPO_PUBLIC_CALSITER_SUPABASE_URL || '',
  anonKey: process.env.EXPO_PUBLIC_CALSITER_SUPABASE_ANON_KEY || '',
};

export const appConfig = {
  webUrl: process.env.EXPO_PUBLIC_CALSITER_APP_URL?.trim() || 'http://localhost:3007',
};

export const isSupabaseRealtimeEnabled = (): boolean => {
  return Boolean(supabaseConfig.url && supabaseConfig.anonKey);
};

const apiBaseUrl = process.env.EXPO_PUBLIC_CALSITER_API_URL?.trim();
const payloadApiKey = process.env.EXPO_PUBLIC_CALSITER_PAYLOAD_API_KEY?.trim();

if (!apiBaseUrl) {
  throw new Error('EXPO_PUBLIC_CALSITER_API_URL is required.');
}
if (!payloadApiKey) {
  throw new Error('EXPO_PUBLIC_CALSITER_PAYLOAD_API_KEY is required.');
}

const isPaymongoSandbox = process.env.EXPO_PUBLIC_CALSITER_PAYMONGO_SANDBOX !== 'false';

export const apiConfig = {
  baseUrl: apiBaseUrl,
  payloadApiKey,
  paymongoPublicKey:
    isPaymongoSandbox
      ? process.env.EXPO_PUBLIC_CALSITER_PAYMONGO_PUBLIC_KEY_SANDBOX || ''
      : process.env.EXPO_PUBLIC_CALSITER_PAYMONGO_PUBLIC_KEY_LIVE || '',
  isPaymongoSandbox,
  isLalamoveSandbox: process.env.EXPO_PUBLIC_CALSITER_LALAMOVE_SANDBOX !== 'false',
};

export type EnvValidationResult = {
  isValid: boolean;
  errors: string[];
};

export const validateEnvironment = (): EnvValidationResult => {
  return { isValid: true, errors: [] };
};

export const debugEnvironmentVariables = () => {
  return;
};