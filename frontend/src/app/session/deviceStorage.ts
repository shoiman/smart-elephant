/**
 * What the session remembers on this device between visits.
 * localStorage can be blocked or full (private modes), so every access is wrapped:
 * a failure just means "nothing remembered", never a crash.
 */
const CHILD_KEY = "smart-elephant.child";
const GUEST_KEY = "smart-elephant.guest";

/** The child this device last played as (a parent with several children), or null */
export function readSelectedChildId(): number | null {
  try {
    const value = Number(window.localStorage.getItem(CHILD_KEY));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeSelectedChildId(childId: number): void {
  try {
    window.localStorage.setItem(CHILD_KEY, String(childId));
  } catch {
    // Not remembered: the parent picks the child again next time
  }
}

export function clearSelectedChildId(): void {
  try {
    window.localStorage.removeItem(CHILD_KEY);
  } catch {
    // Nothing to clear
  }
}

/** True when this device has started a guest game: on the next visit the guest is restored */
export function hasGuestFlag(): boolean {
  try {
    return window.localStorage.getItem(GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

export function setGuestFlag(): void {
  try {
    window.localStorage.setItem(GUEST_KEY, "1");
  } catch {
    // The guest lives on in the server session cookie for this visit
  }
}

export function clearGuestFlag(): void {
  try {
    window.localStorage.removeItem(GUEST_KEY);
  } catch {
    // Nothing to clear
  }
}

const GUEST_CARD_KEY = "smart-elephant.guestCardHidden";

/** Did the parent close the "save the stars" card during this visit? (sessionStorage: a new visit shows it again) */
export function isGuestCardHidden(): boolean {
  try {
    return window.sessionStorage.getItem(GUEST_CARD_KEY) === "1";
  } catch {
    return false;
  }
}

export function hideGuestCard(): void {
  try {
    window.sessionStorage.setItem(GUEST_CARD_KEY, "1");
  } catch {
    // The card comes back on the next page load: not worth more than that
  }
}
