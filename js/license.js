/* DeckMind Pro license flow (client side) — shared snapmark-license Worker /verify.
   Zero credentials; the Worker PLAN_DECKMIND_LIFETIME_PRICE env and the Paddle priceId are set by the user. */
const VERIFY_ENDPOINT = 'https://snapmark-license.463102527.workers.dev/verify';
const BUYOUT_LINK = 'https://snapmark-t3-checkout.pages.dev/?priceId=pri_01m9h8n9t3y7rz06fzak82v7dn';
const KEY = 'deckmind_pro_key';

export function isPro() { try { return Boolean(localStorage.getItem(KEY)); } catch (e) { return false; } }
export function setPro(k) { try { localStorage.setItem(KEY, String(k || '').trim()); } catch (e) {} }

export async function verifyLicense(key) {
  const license = String(key || '').trim();
  if (!license) return { valid: false, error: 'Enter a license key.' };
  try {
    const res = await fetch(VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license })
    });
    const data = await res.json();
    if (data.valid) { setPro(license); return { valid: true, plan: data.plan, billing: data.billing }; }
    return { valid: false, error: data.error || 'Invalid or expired license.' };
  } catch (e) {
    return { valid: false, error: 'Could not reach the license service: ' + (e.message || e) };
  }
}

export function openCheckout() { window.open(BUYOUT_LINK, '_blank', 'noopener'); }
