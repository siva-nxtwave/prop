// Manually add the usernames that are allowed to access the website
export const ALLOWED_USERNAMES = ['Jinwoo', 'Hinata'];

function parseAcceptedNames(rawValue) {
  if (Array.isArray(rawValue)) {
    return rawValue.map((name) => String(name).trim()).filter(Boolean);
  }
  if (typeof rawValue === 'string') {
    return rawValue
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
  }
  return [];
}

const envAcceptedNames = parseAcceptedNames(
  import.meta.env?.VITE_ACCEPTED_NAMES || import.meta.env?.VITE_ACCEPTED_NAME
);
const manualAcceptedNames = parseAcceptedNames(ALLOWED_USERNAMES);
const acceptedNames =
  envAcceptedNames.length > 0 ? envAcceptedNames : manualAcceptedNames;

const displayName = (
  import.meta.env?.VITE_DISPLAY_NAME ||
  acceptedNames[0] ||
  'Siva'
).trim();

export const letterConfig = {
  acceptedNames,
  displayName,

  // Completely neutral entrance shown to anyone visiting the URL
  neutralGate: {
    pageTitle: 'Welcome',
    heading: 'Welcome',
    subtitle: 'Please enter your name to continue.',
    inputLabel: 'Name',
    placeholder: 'Your name',
    buttonLabel: 'Continue',
    rejectionMessage: "Sorry, access isn't available for this name.",
  },

  // Unlocked digital love letter experience
  experience: {
    siteTitle: 'A Little World Made Just for You',
    siteTagline:
      'Some feelings are difficult to say out loud. So I created this little world to tell you mine.',
    displayName,
    welcome: {
      greetingPrefix: 'Hey,',
      subheadline: "There's something I've wanted to tell you.",
      paragraphs: [
        "I don't know whether you'll smile, laugh, or feel surprised after seeing this.",
        "But I hope you'll give me a few minutes.",
      ],
      continueLabel: 'Continue',
    },
    story: {
      eyebrow: 'Chapter I · Quiet Moments',
      title: 'How I Feel',
      paragraphs: [
        'Sometimes, an ordinary day becomes a little more special because of one person.',
        "I don't know exactly when it started, but seeing you became something I quietly look forward to.",
        'Even on ordinary working days, a brief glimpse of you can make my day feel different.',
        "There have been moments when I wanted to say hello, but couldn't find the courage.",
        "Sometimes I see you, and sometimes I don't. And when I don't, I find myself hoping that maybe tomorrow I'll get another chance.",
        "I know we haven't really spoken yet. I don't know much about you. But something about you made me want to take this little step.",
        "I don't want to pretend that I know you already. I would genuinely like the opportunity to get to know you.",
      ],
    },
    emotions: {
      eyebrow: 'Chapter II · Unspoken',
      title: 'Things I Never Had The Courage To Say',
      statements: [
        'I get nervous when I think about talking to you.',
        'Sometimes I struggle even to look directly at you.',
        'I have imagined saying hello countless times.',
        "I don't need a perfect conversation. Even a simple hello would mean a lot.",
        "I don't know what you think about me, and I respect that.",
      ],
    },
    proposal: {
      eyebrow: 'Chapter III · Honest Heart',
      prelude: "There's one thing I really want to ask you...",
      question: 'Would you give me a chance to get to know you?',
      reassurance: [
        "I'm not asking you to feel the same way I do.",
        'I just wanted to be honest about how I feel.',
        "Whatever your answer is, I'll respect it.",
      ],
    },
    choice: {
      eyebrow: 'Chapter IV · Your Choice',
      prompt:
        'Whatever your answer, thank you for taking the time to read my little story.',
      acceptLabel: "I'd like to talk to you ❤️",
      timeLabel: 'I need some time.',
      declineLabel: 'Not interested',
      timeResponse:
        "That's okay. Take all the time you need. There's no pressure, no expectations. Whenever you're comfortable, I'd be happy to talk. Until then, take care.",
      timeLegacyResponse:
        "That's completely okay. Take your time. Thank you for listening to my feelings. ❤️",
      declineResponse:
        'Thank you for being honest. I completely respect your feelings and wish you all the best.',
      whatsappNumber: (
        import.meta.env?.VITE_WHATSAPP_NUMBER || '919360478741'
      ).trim(),
      whatsappMessage: (
        import.meta.env?.VITE_WHATSAPP_MESSAGE ||
        "Hi! I saw your website. I'd like to talk to you."
      ).trim(),
    },
  },
};
