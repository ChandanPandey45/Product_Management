export const ALLOWED_EMAILS = [
  'naseem@tranzita.com',
  'zafar@tranzita.com',
  'abhinav@tranzita.com',
  'umesh@tranzita.com',
  'chandan@tranzita.com',
] as const;

export function isAllowedIdentity(payload: Record<string, unknown>): boolean {
  const firebase = payload.firebase;
  return typeof payload.email === 'string'
    && ALLOWED_EMAILS.some(email => email === payload.email)
    && payload.email_verified === true
    && typeof payload.sub === 'string'
    && payload.sub.length > 0
    && typeof firebase === 'object'
    && firebase !== null
    && 'sign_in_provider' in firebase
    && firebase.sign_in_provider === 'google.com';
}
