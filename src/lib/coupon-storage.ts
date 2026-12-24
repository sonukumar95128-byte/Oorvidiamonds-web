const STORAGE_KEY = "oorvi-coupon";

export function getStoredCoupon(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredCoupon(code: string | null) {
  try {
    if (code) localStorage.setItem(STORAGE_KEY, code);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable — the coupon just won't carry over to the next page
  }
}
