/**
 * Auth stub — Phase 2: JWT + phone OTP (Twilio / local SMS).
 * For now: no real auth; localStorage for "logged in" state and farm profile.
 */

const AUTH_KEY = "krishi_sahayak_auth";
const FARM_PROFILE_KEY = "krishi_sahayak_farm_profile";

export interface UserStub {
  id: string;
  phone?: string;
  name?: string;
  locale?: string;
}

export interface FarmProfileStub {
  location?: string;
  area?: string;
  crops?: string[];
  preferences?: Record<string, string>;
}

export function getStoredUser(): UserStub | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as UserStub) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserStub | null): void {
  if (user) localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  else localStorage.removeItem(AUTH_KEY);
}

export function getStoredFarmProfile(): FarmProfileStub | null {
  try {
    const raw = localStorage.getItem(FARM_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as FarmProfileStub) : null;
  } catch {
    return null;
  }
}

export function setStoredFarmProfile(profile: FarmProfileStub | null): void {
  if (profile) localStorage.setItem(FARM_PROFILE_KEY, JSON.stringify(profile));
  else localStorage.removeItem(FARM_PROFILE_KEY);
}

export function isAuthenticated(): boolean {
  return getStoredUser() != null;
}

/** Phase 2: call backend /auth/otp/send and /auth/otp/verify */
export async function sendOtp(_phone: string): Promise<{ ok: boolean; message?: string }> {
  return { ok: true, message: "OTP sent (stub)" };
}

export async function verifyOtp(_phone: string, _code: string): Promise<{ ok: boolean; user?: UserStub }> {
  setStoredUser({ id: "stub-1", phone: _phone, name: "Farmer" });
  return { ok: true, user: getStoredUser()! };
}

export function logout(): void {
  setStoredUser(null);
}
