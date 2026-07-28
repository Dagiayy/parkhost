import { randomInt } from 'crypto';

// Excludes visually-ambiguous characters (0/O, 1/I/L) - this code gets read aloud or
// relayed by a manager to an attendant over phone/text, not copy-pasted. crypto.randomInt
// (not Math.random) - this is a real login credential, not a display-only label.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 8;

/**
 * Generates a one-time-displayed login code for a server-created account (currently:
 * manager-creates-attendant). Never client-supplied - see CreateAttendantInput, which
 * has no password field at all. Hashed and stored exactly like a normal password
 * (bcrypt, same PASSWORD_HASH_ROUNDS) - this is the real credential for the normal login
 * flow. See generatePin() below for the separate, weaker, post-auth shift-start PIN.
 */
export function generateLoginCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

const PIN_LENGTH = 4;

/**
 * Generates a shift-start PIN (see planpinauth.md) - matches the mobile attendant app's
 * existing 4-digit numpad UI (quick_numpad.dart, login_shift_screen.dart) exactly, which
 * predates this backend implementation. Deliberately weak on its own (10,000 possible
 * values) because it isn't one on its own: pin.service.ts only ever checks it for a
 * caller who already holds a valid access token (requireAuth already ran), and
 * pinRateLimiter caps attempts hard. Never a way to obtain a session from scratch.
 */
export function generatePin(): string {
  return String(randomInt(0, 10000)).padStart(PIN_LENGTH, '0');
}
