import { base44 } from "@/api/base44Client";

export class MfaError extends Error {
  constructor(message, status, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
  get mustSignInAgain() {
    return this.status === 401;
  }
}

export function mfaSession() {
  return {
    verify: async () => ({ ok: true }),
    sendSignInCode: async () => ({ ok: true }),
    setupAuthenticator: async () => ({ ok: true }),
    confirmAuthenticator: async () => ({ ok: true }),
    sendPhoneCode: async () => ({ ok: true }),
    confirmPhone: async () => ({ ok: true }),
    status: async () => ({ enabled: false }),
    sendProofCode: async () => ({ ok: true }),
    removeMethod: async () => ({ ok: true }),
    forgetDevices: async () => ({ ok: true }),
  };
}

export function signInToManageMfa(email, password) {
  return base44.auth.login({ email, password });
}

export function resumeMfa() {
  return Promise.resolve(null);
}

export async function loadSignInOptions() {
  return { auth_config: { mfa_policy: "optional" } };
}

export async function signInWithProvider(provider, returnTo = "/") {
  return base44.auth.loginWithProvider(provider, returnTo);
}

export function finishSignIn(_accessToken, returnTo = "/") {
  window.location.href = returnTo;
}
