import { letterConfig } from '../config/letterConfig.js';

const UNLOCK_STORAGE_KEY = 'site_access_unlocked';
const ACTIVE_USER_STORAGE_KEY = 'site_access_username';

export function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function toAcceptedNameList(acceptedNames) {
  if (Array.isArray(acceptedNames)) {
    return acceptedNames
      .map((name) => (typeof name === 'string' ? name.trim() : ''))
      .filter(Boolean);
  }
  if (typeof acceptedNames === 'string') {
    return acceptedNames
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
  }
  return [];
}

export function findAcceptedName(
  enteredName,
  acceptedNames = letterConfig.acceptedNames
) {
  const normalizedInput = normalizeName(enteredName);
  if (!normalizedInput) return null;

  const candidates = toAcceptedNameList(acceptedNames);
  return (
    candidates.find((candidate) => normalizeName(candidate) === normalizedInput) ||
    null
  );
}

export function isNameAccepted(
  enteredName,
  acceptedNames = letterConfig.acceptedNames
) {
  return Boolean(findAcceptedName(enteredName, acceptedNames));
}

export function getExperienceForUser(username) {
  const displayName =
    typeof username === 'string' && username.trim()
      ? username.trim()
      : letterConfig.experience.displayName;

  return {
    ...letterConfig.experience,
    displayName,
  };
}

export function isSessionUnlocked() {
  try {
    return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getActiveUsername(acceptedNames = letterConfig.acceptedNames) {
  try {
    if (sessionStorage.getItem(UNLOCK_STORAGE_KEY) !== 'true') {
      return '';
    }
    const storedName = sessionStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!storedName) {
      return letterConfig.experience.displayName;
    }
    return (
      findAcceptedName(storedName, acceptedNames) ||
      letterConfig.experience.displayName
    );
  } catch {
    return '';
  }
}

export function verifyVisitorName(
  enteredName,
  acceptedNames = letterConfig.acceptedNames
) {
  const matchedName = findAcceptedName(enteredName, acceptedNames);
  if (matchedName) {
    try {
      sessionStorage.setItem(UNLOCK_STORAGE_KEY, 'true');
      sessionStorage.setItem(ACTIVE_USER_STORAGE_KEY, matchedName);
    } catch {
      // Ignore private browsing storage limits
    }
    return {
      verified: true,
      username: matchedName,
      experience: getExperienceForUser(matchedName),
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
    sessionStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
  } catch {
    // Ignore storage limits
  }
}
