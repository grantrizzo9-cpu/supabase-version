/**
 * Validates a Bitcoin address (Legacy, SegWit, and Native SegWit/Bech32)
 * This performs structural and alphabet checks.
 */
export function validateBitcoinAddress(address: string): { isValid: boolean; error?: string } {
  if (!address) return { isValid: false, error: 'Address is required' };

  // Legacy (P2PKH) - Starts with 1
  const legacyRegex = /^[1][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
  // SegWit (P2SH) - Starts with 3
  const segwitRegex = /^[3][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
  // Native SegWit (Bech32) - Starts with bc1
  const bech32Regex = /^bc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{39,59}$/;

  if (address.startsWith('1')) {
    if (!legacyRegex.test(address)) {
      return { isValid: false, error: 'Invalid Legacy address format or character' };
    }
    return { isValid: true };
  }

  if (address.startsWith('3')) {
    if (!segwitRegex.test(address)) {
      return { isValid: false, error: 'Invalid SegWit address format or character' };
    }
    return { isValid: true };
  }

  if (address.startsWith('bc1')) {
    if (!bech32Regex.test(address)) {
      return { isValid: false, error: 'Invalid Bech32 (Native SegWit) address format' };
    }
    return { isValid: true };
  }

  return { isValid: false, error: 'Address must start with 1, 3, or bc1' };
}
