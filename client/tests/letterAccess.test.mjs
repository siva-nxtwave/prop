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

  it('unlocks full letter experience with exact preserved original text', () => {
    resetLetterSession();

    const rejected = verifyVisitorName('Alex');
    assert.equal(rejected.verified, false);
    assert.equal(rejected.message, letterConfig.neutralGate.rejectionMessage);
    assert.equal(rejected.experience, undefined);

    const firstAllowed = ALLOWED_USERNAMES[0];
    const accepted = verifyVisitorName(`  ${firstAllowed.toUpperCase()} `);
    assert.equal(accepted.verified, true);
    assert.equal(accepted.username, firstAllowed);
    assert.equal(accepted.experience.displayName, firstAllowed);
    assert.equal(accepted.experience.siteTitle, 'A Little World Made Just for You');
    assert.equal(
      accepted.experience.welcome.subheadline,
      "There's something I've wanted to tell you."
    );
    assert.equal(accepted.experience.story.eyebrow, 'Chapter I · Quiet Moments');
    assert.equal(accepted.experience.story.title, 'How I Feel');
    assert.deepEqual(accepted.experience.story.paragraphs, [
      'Sometimes, an ordinary day becomes a little more special because of one person.',
      "I don't know exactly when it started, but seeing you became something I quietly look forward to.",
      'Even on ordinary working days, a brief glimpse of you can make my day feel different.',
      "There have been moments when I wanted to say hello, but couldn't find the courage.",
      "Sometimes I see you, and sometimes I don't. And when I don't, I find myself hoping that maybe tomorrow I'll get another chance.",
      "I know we haven't really spoken yet. I don't know much about you. But something about you made me want to take this little step.",
      "I don't want to pretend that I know you already. I would genuinely like the opportunity to get to know you.",
    ]);
    assert.equal(
      accepted.experience.emotions.title,
      'Things I Never Had The Courage To Say'
    );
    assert.deepEqual(accepted.experience.emotions.statements, [
      'I get nervous when I think about talking to you.',
      'Sometimes I struggle even to look directly at you.',
      'I have imagined saying hello countless times.',
      "I don't need a perfect conversation. Even a simple hello would mean a lot.",
      "I don't know what you think about me, and I respect that.",
    ]);
    assert.equal(
      accepted.experience.proposal.question,
      'Would you give me a chance to get to know you?'
    );
    assert.equal(accepted.experience.choice.acceptLabel, "I'd like to talk to you ❤️");
    assert.equal(accepted.experience.choice.timeLabel, 'I need some time.');
    assert.equal(accepted.experience.choice.declineLabel, 'Not interested');
    assert.equal(
      accepted.experience.choice.timeResponse,
      "That's okay. Take all the time you need. There's no pressure, no expectations. Whenever you're comfortable, I'd be happy to talk. Until then, take care."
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
