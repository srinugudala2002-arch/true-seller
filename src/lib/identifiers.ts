export type IdentifierType = 'phone' | 'upi';

/**
 * Accepts: 10 digits, +91 + 10 digits, or 91 + 10 digits, optionally with
 * spaces between digit groups (e.g. "98765 43210", "+91 98765 43210").
 * Returns the bare 10-digit number; anything else is returned unchanged
 * (apart from trimming) so validation rejects it.
 */
export function normalizePhone(input: string): string {
  const trimmed = input.trim();

  // Only treat as a phone-with-spaces if it is made up of digits, spaces and an optional leading "+".
  // Letters or other symbols are left alone so validation can reject them.
  if (!/^\+?[\d\s]+$/.test(trimmed)) {
    return trimmed;
  }

  const compact = trimmed.replace(/\s+/g, '');

  if (/^\+91\d{10}$/.test(compact)) {
    return compact.slice(3);
  }
  if (/^91\d{10}$/.test(compact)) {
    return compact.slice(2);
  }

  return compact;
}

export function normalizeUpi(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, '');
}

export function detectType(identifier: string): IdentifierType {
  return identifier.includes('@') ? 'upi' : 'phone';
}

export function normalizeIdentifier(input: string, type?: IdentifierType): string {
  const trimmed = input.trim();
  const resolved = type ?? detectType(trimmed);
  return resolved === 'phone' ? normalizePhone(trimmed) : normalizeUpi(trimmed);
}

/** Indian mobile: exactly 10 digits, starting with 6–9. */
export function isValidIndianPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone);
}

/**
 * UPI ID: local-part@handle (e.g. name@okaxis, 9876543210@ybl).
 * Local part: letters, digits, ., _, -
 * Handle: starts with a letter, then letters/digits
 */
export function isValidUpiId(upi: string): boolean {
  return /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/i.test(upi);
}

export type ValidateResult =
  | { ok: true; value: string; type: IdentifierType }
  | { ok: false; error: string };

export function validateIdentifier(input: string, type?: IdentifierType): ValidateResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: type === 'upi' ? 'Please enter a UPI ID.' : 'Please enter a phone number.' };
  }

  const resolved = type ?? detectType(trimmed);
  const value = normalizeIdentifier(trimmed, resolved);

  if (resolved === 'phone') {
    if (!/^\d+$/.test(value)) {
      return {
        ok: false,
        error: 'Enter a valid Indian mobile number (10 digits). You can include +91 or 91.',
      };
    }
    if (!isValidIndianPhone(value)) {
      if (value.length !== 10) {
        return {
          ok: false,
          error: 'Indian mobile numbers must be 10 digits (after removing +91 / 91).',
        };
      }
      return {
        ok: false,
        error: 'Indian mobile numbers must start with 6, 7, 8, or 9.',
      };
    }
    return { ok: true, value, type: 'phone' };
  }

  if (!value.includes('@')) {
    return { ok: false, error: 'UPI ID must look like name@bank (e.g. seller@okaxis).' };
  }
  if (!isValidUpiId(value)) {
    return {
      ok: false,
      error: 'Enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl).',
    };
  }
  return { ok: true, value, type: 'upi' };
}
