import { letterConfig } from '../config/letterConfig.js';

const UNLOCK_STORAGE_KEY = 'site_access_unlocked';
const ACTIVE_USER_STORAGE_KEY = 'site_access_username';

let activeSessionUsername = '';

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
  return Boolean(activeSessionUsername);
}

export function getActiveUsername(acceptedNames = letterConfig.acceptedNames) {
  if (!activeSessionUsername) {
    return '';
  }
  return findAcceptedName(activeSessionUsername, acceptedNames) || '';
}

export function verifyVisitorName(
  enteredName,
  acceptedNames = letterConfig.acceptedNames
) {
  const matchedName = findAcceptedName(enteredName, acceptedNames);
  if (matchedName) {
    activeSessionUsername = matchedName;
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
  activeSessionUsername = '';
  try {
    sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    sessionStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
  } catch {
    // Ignore storage limits
  }
}
