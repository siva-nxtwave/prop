import { letterConfig } from '../config/letterConfig.js';

const UNLOCK_STORAGE_KEY = 'site_access_unlocked';

export function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isNameAccepted(enteredName, acceptedName = letterConfig.acceptedName) {
  const normalizedInput = normalizeName(enteredName);
  const normalizedAccepted = normalizeName(acceptedName);
  return Boolean(normalizedInput && normalizedAccepted && normalizedInput === normalizedAccepted);
}

export function isSessionUnlocked() {
  try {
    return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function verifyVisitorName(enteredName) {
  if (isNameAccepted(enteredName)) {
    try {
      sessionStorage.setItem(UNLOCK_STORAGE_KEY, 'true');
    } catch {
      // Ignore private browsing storage limits
    }
    return {
      verified: true,
      experience: letterConfig.experience,
    };
  }

  return {
    verified: false,
    message: letterConfig.neutralGate.rejectionMessage,
  };
}

export function resetLetterSession() {
  try {
    sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
  } catch {
    // Ignore storage limits
  }
}
