import { createRemoteJWKSet, jwtVerify, errors } from 'jose';
import { isAllowedIdentity } from './authPolicy';

const keys = createRemoteJWKSet(new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
));

export async function verifySession(token: string): Promise<boolean> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not configured.');

  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
    });
    const now = Math.floor(Date.now() / 1000);
    return typeof payload.iat === 'number' && payload.iat <= now
      && typeof payload.auth_time === 'number' && payload.auth_time <= now
      && isAllowedIdentity(payload);
  } catch (error) {
    if (error instanceof errors.JWTInvalid || error instanceof errors.JWTClaimValidationFailed
      || error instanceof errors.JWTExpired || error instanceof errors.JWSSignatureVerificationFailed
      || error instanceof errors.JWKSNoMatchingKey || error instanceof errors.JWSInvalid
      || error instanceof errors.JOSEAlgNotAllowed) return false;
    throw error;
  }
}
