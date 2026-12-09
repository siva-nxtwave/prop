import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { letterConfig } from '../src/config/letterConfig.js';
import {
  isNameAccepted,
  normalizeName,
  resetLetterSession,
  verifyVisitorName,
} from '../src/services/letterAccess.js';

describe('Frontend Name Gate & Letter Configuration', () => {
  it('keeps the opening gate completely neutral without romantic hints', () => {
    const serializedGate = JSON.stringify(letterConfig.neutralGate).toLowerCase();
    assert.equal(serializedGate.includes('love'), false);
    assert.equal(serializedGate.includes('little world'), false);
    assert.equal(serializedGate.includes('propose'), false);
    assert.equal(serializedGate.includes('siva'), false);
    assert.equal(letterConfig.neutralGate.pageTitle, 'Welcome');
  });

  it('normalizes whitespace and matches accepted name case-insensitively', () => {
    assert.equal(normalizeName('  sIvA  '), 'siva');
    assert.equal(isNameAccepted('  sIvA  ', 'Siva'), true);
    assert.equal(isNameAccepted('Stranger', 'Siva'), false);
    assert.equal(isNameAccepted('', 'Siva'), false);
  });

  it('unlocks full letter experience only when the accepted name matches', () => {
    resetLetterSession();

    const rejected = verifyVisitorName('Alex');
    assert.equal(rejected.verified, false);
    assert.equal(rejected.message, letterConfig.neutralGate.rejectionMessage);
    assert.equal(rejected.experience, undefined);

    const accepted = verifyVisitorName('  SIVA ');
    assert.equal(accepted.verified, true);
    assert.equal(accepted.experience.displayName, 'Siva');
    assert.equal(accepted.experience.story.paragraphs.length, 7);
    assert.equal(accepted.experience.emotions.statements.length, 5);
    assert.equal(
      accepted.experience.proposal.question,
      'Would you give me a chance to get to know you?'
    );
    assert.equal(accepted.experience.choice.whatsappNumber, '919360478741');
  });
});
