import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALLOWED_USERNAMES, letterConfig } from '../src/config/letterConfig.js';
import {
  findAcceptedName,
  getActiveUsername,
  getExperienceForUser,
  isNameAccepted,
  isSessionUnlocked,
  normalizeName,
  resetLetterSession,
  verifyVisitorName,
} from '../src/services/letterAccess.js';

function createStorageMock() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe('Frontend Name Gate & Letter Configuration', () => {
  it('keeps the opening gate completely neutral without romantic hints', () => {
    const serializedGate = JSON.stringify(letterConfig.neutralGate).toLowerCase();
    assert.equal(serializedGate.includes('love'), false);
    assert.equal(serializedGate.includes('little world'), false);
    assert.equal(serializedGate.includes('propose'), false);
    assert.equal(serializedGate.includes('siva'), false);
    assert.equal(letterConfig.neutralGate.pageTitle, 'Welcome');
    assert.equal(Array.isArray(ALLOWED_USERNAMES), true);
    assert.equal(Array.isArray(letterConfig.acceptedNames), true);
    assert.deepEqual(letterConfig.acceptedNames, ALLOWED_USERNAMES);
  });

  it('normalizes whitespace and matches accepted names list case-insensitively', () => {
    assert.equal(normalizeName('  sIvA  '), 'siva');
    assert.equal(isNameAccepted('  sIvA  ', 'Siva'), true);
    assert.equal(isNameAccepted('  pRiYa  ', ['Siva', 'Priya']), true);
    assert.equal(findAcceptedName('  pRiYa  ', ['Siva', 'Priya']), 'Priya');
    assert.equal(isNameAccepted('Stranger', ['Siva', 'Priya']), false);
    assert.equal(isNameAccepted('', ['Siva', 'Priya']), false);
  });

  it('unlocks full letter experience and uses the logged-in username', () => {
    resetLetterSession();

    const rejected = verifyVisitorName('Alex');
    assert.equal(rejected.verified, false);
    assert.equal(rejected.message, letterConfig.neutralGate.rejectionMessage);
    assert.equal(rejected.experience, undefined);

    const accepted = verifyVisitorName('  SIVA ');
    assert.equal(accepted.verified, true);
    assert.equal(accepted.username, 'Siva');
    assert.equal(accepted.experience.displayName, 'Siva');
    assert.equal(accepted.experience.story.paragraphs.length, 7);
    assert.equal(accepted.experience.emotions.statements.length, 5);
    assert.equal(
      accepted.experience.proposal.question,
      'Would you give me a chance to get to know you?'
    );
    assert.equal(accepted.experience.choice.whatsappNumber, '919360478741');

    const acceptedFromList = verifyVisitorName('  priya ', ['Siva', 'Priya']);
    assert.equal(acceptedFromList.verified, true);
    assert.equal(acceptedFromList.username, 'Priya');
    assert.equal(acceptedFromList.experience.displayName, 'Priya');
  });

  it('keeps unlock state in memory only and clears any stored session on reset', () => {
    const previousStorage = globalThis.sessionStorage;
    const mockStorage = createStorageMock();
    mockStorage.setItem('site_access_unlocked', 'true');
    mockStorage.setItem('site_access_username', 'Priya');
    globalThis.sessionStorage = mockStorage;

    try {
      const result = verifyVisitorName('  priya ', ['Siva', 'Priya']);
      assert.equal(result.verified, true);
      assert.equal(isSessionUnlocked(), true);
      assert.equal(getActiveUsername(['Siva', 'Priya']), 'Priya');
      assert.equal(
        getExperienceForUser(getActiveUsername(['Siva', 'Priya'])).displayName,
        'Priya'
      );

      resetLetterSession();
      assert.equal(isSessionUnlocked(), false);
      assert.equal(getActiveUsername(['Siva', 'Priya']), '');
      assert.equal(mockStorage.getItem('site_access_unlocked'), null);
      assert.equal(mockStorage.getItem('site_access_username'), null);
    } finally {
      if (previousStorage === undefined) {
        delete globalThis.sessionStorage;
      } else {
        globalThis.sessionStorage = previousStorage;
      }
    }
  });
});
