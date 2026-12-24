import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ambientAudio } from './audio/ambientAudio';
import AmbientControls from './components/AmbientControls';
import ChoiceSection from './components/ChoiceSection';
import CinematicWelcome from './components/CinematicWelcome';
import EmotionsSection from './components/EmotionsSection';
import LivePopupModal from './components/LivePopupModal';
import NameGate from './components/NameGate';
import ProgressRail from './components/ProgressRail';
import ProposalReveal from './components/ProposalReveal';
import ScrollProgressBar from './components/ScrollProgressBar';
import StarfieldBackground from './components/StarfieldBackground';
import StorySection from './components/StorySection';
import { letterConfig } from './config/letterConfig';
import {
  getThemeById,
  loadSavedThemeId,
  saveThemeId,
} from './config/themes';
import {
  getExperienceForUser,
  resetLetterSession,
  verifyVisitorName,
} from './services/letterAccess';
import {
  fetchUserState,
  formatLockMessage,
  resetVisitorSessionTracking,
  setActiveVisitorUsername,
  trackButtonClick,
  trackSectionViewOnce,
  trackVisitorEvent,
} from './services/visitorIq';

const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

const CHAPTER_IDS = ['welcome', 'story', 'emotions', 'proposal', 'choice'];
const SEEN_LIVE_MESSAGES_KEY = 'visitor_seen_live_messages';

function loadSeenMessageIds() {
  try {
    const raw = window.localStorage.getItem(SEEN_LIVE_MESSAGES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSeenMessageId(id) {
  try {
    const existing = loadSeenMessageIds();
    existing.add(id);
    window.localStorage.setItem(
      SEEN_LIVE_MESSAGES_KEY,
      JSON.stringify(Array.from(existing).slice(-100))
    );
  } catch {
    // Ignore storage limits
  }
}

function isAdminPath() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/')
  );
}

export default function App() {
  const [adminRoute] = useState(() => isAdminPath());
  const [unlocked, setUnlocked] = useState(false);
  const [activeUsername, setActiveUsername] = useState('');
  const [lockNotice, setLockNotice] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeSection, setActiveSection] = useState('welcome');
  const [themeId, setThemeId] = useState(() => loadSavedThemeId());
  const [activeLiveMessage, setActiveLiveMessage] = useState(null);
  const seenMessageIdsRef = useRef(loadSeenMessageIds());

  const experience = getExperienceForUser(activeUsername);
  const gateConfig = letterConfig.neutralGate;
  const activeTheme = getThemeById(themeId);

  const lockWebsite = useCallback((noticeMessage = '') => {
    ambientAudio.stop();
    setSoundEnabled(false);
    resetLetterSession();
    resetVisitorSessionTracking();
    setActiveLiveMessage(null);
    setActiveUsername('');
    setActiveSection('welcome');
    setLockNotice(typeof noticeMessage === 'string' ? noticeMessage : '');
    setUnlocked(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (adminRoute) return;
    document.documentElement.setAttribute('data-theme', themeId);
    saveThemeId(themeId);
  }, [themeId, adminRoute]);

  useEffect(() => {
    if (adminRoute) return;
    document.title = unlocked ? experience.siteTitle : gateConfig.pageTitle;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        unlocked ? activeTheme.themeMetaColor : '#f8fafc'
      );
    }
  }, [
    adminRoute,
    unlocked,
    experience.siteTitle,
    gateConfig.pageTitle,
    activeTheme.themeMetaColor,
  ]);

  useEffect(() => {
    if (adminRoute) return undefined;

    resetLetterSession();

    const handlePopState = () => {
      lockWebsite('');
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        lockWebsite('');
      }
    };

    const handlePageLeave = () => {
      trackVisitorEvent('session_end', {}, { beacon: true });
      ambientAudio.stop();
      resetLetterSession();
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageLeave);
    window.addEventListener('beforeunload', handlePageLeave);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageLeave);
      window.removeEventListener('beforeunload', handlePageLeave);
      ambientAudio.stop();
    };
  }, [adminRoute, lockWebsite]);

  useEffect(() => {
    if (adminRoute || !unlocked) return undefined;

    trackSectionViewOnce('welcome');

    const observers = [];
    for (const id of CHAPTER_IDS) {
      const element = document.getElementById(id);
      if (!element) continue;

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(id);
              trackSectionViewOnce(id);
            }
          }
        },
        { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 }
      );

      observer.observe(element);
      observers.push(observer);
    }

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, [adminRoute, unlocked]);

  // Live poll for admin user lock & live popup messages
  useEffect(() => {
    if (adminRoute || !unlocked || !activeUsername) return undefined;

    let cancelled = false;
    const syncUserState = async () => {
      if (document.hidden) return;
      const state = await fetchUserState(activeUsername);
      if (cancelled || !state) return;

      if (state.lock?.locked) {
        lockWebsite(
          formatLockMessage(state.lock.remainingSeconds, state.lock.reason)
        );
        return;
      }

      if (Array.isArray(state.messages) && state.messages.length > 0) {
        const unseen = state.messages.find(
          (msg) => msg?.id && !seenMessageIdsRef.current.has(msg.id)
        );
        if (unseen) {
          setActiveLiveMessage(unseen);
        }
      }
    };

    syncUserState();
    const intervalId = window.setInterval(syncUserState, 1500);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [adminRoute, unlocked, activeUsername, lockWebsite]);

  if (adminRoute) {
    return (
      <Suspense
        fallback={
          <main className="flex min-h-[100dvh] items-center justify-center bg-[#07080d] text-xs text-zinc-400">
            Loading...
          </main>
        }
      >
        <AdminDashboard />
      </Suspense>
    );
  }

  const handleToggleSound = async () => {
    const playing = await ambientAudio.toggle();
    setSoundEnabled(playing);
    trackButtonClick(playing ? 'Music On' : 'Music Off', { section: activeSection });
  };

  const handleSelectTheme = (nextThemeId) => {
    setThemeId(nextThemeId);
    const chosen = getThemeById(nextThemeId);
    trackVisitorEvent('theme_select', { theme: nextThemeId });
    trackButtonClick(`Theme: ${chosen.name}`, { section: activeSection });
  };

  const handleDismissLiveMessage = (messageId) => {
    if (messageId) {
      seenMessageIdsRef.current.add(messageId);
      saveSeenMessageId(messageId);
    }
    setActiveLiveMessage(null);
  };

  const handleVerifyName = async (enteredName) => {
    const result = verifyVisitorName(enteredName);
    if (result.verified) {
      const loggedUser = result.username || result.experience.displayName;
      const liveState = await fetchUserState(loggedUser);
      if (liveState?.lock?.locked) {
        resetLetterSession();
        const msg = formatLockMessage(
          liveState.lock.remainingSeconds,
          liveState.lock.reason
        );
        trackVisitorEvent(
          'invalid_login',
          { attemptedUsername: `${loggedUser} (locked)` },
          { username: '' }
        );
        return { verified: false, message: msg };
      }

      if (!window.history.state?.letterUnlocked) {
        window.history.pushState({ letterUnlocked: true }, '');
      }
      resetVisitorSessionTracking();
      setActiveVisitorUsername(loggedUser);
      trackVisitorEvent('login', { username: loggedUser }, { username: loggedUser });
      trackVisitorEvent('page_view', { page: 'letter' }, { username: loggedUser });

      ambientAudio
        .start()
        .then((playing) => {
          setSoundEnabled(playing);
        })
        .catch(() => {
          setSoundEnabled(false);
        });

      setLockNotice('');
      setActiveUsername(loggedUser);
      setUnlocked(true);
      setActiveSection('welcome');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      trackVisitorEvent(
        'invalid_login',
        { attemptedUsername: String(enteredName || '').trim().slice(0, 80) },
        { username: '' }
      );
    }
    return result;
  };

  const handleResetGate = () => {
    trackButtonClick('Lock', { section: activeSection });
    lockWebsite('');
  };

  const scrollToSection = (sectionId, buttonLabel = '', fromSection = '') => {
    if (buttonLabel) {
      trackButtonClick(buttonLabel, {
        from: fromSection || activeSection,
        to: sectionId,
      });
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!unlocked) {
    return (
      <NameGate
        gateConfig={gateConfig}
        onSubmitName={handleVerifyName}
        lockNotice={lockNotice}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100dvh] bg-base text-warm transition-colors duration-700 selection:bg-rose/30 selection:text-warm">
        <ScrollProgressBar />

        <StarfieldBackground
          intensity={activeSection === 'proposal' ? 'radiant' : 'calm'}
          themeId={themeId}
        />

        <AmbientControls
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          isUnlocked
          onResetGate={handleResetGate}
          themeId={themeId}
          onSelectTheme={handleSelectTheme}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key="story-experience"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 pb-24 lg:pb-12"
          >
            <ProgressRail
              activeSection={activeSection}
              onNavigate={(sectionId) =>
                scrollToSection(sectionId, `Nav: ${sectionId}`, activeSection)
              }
            />

            <main>
              <CinematicWelcome
                displayName={experience.displayName}
                welcome={experience.welcome}
                onContinue={() =>
                  scrollToSection('story', experience.welcome.continueLabel, 'welcome')
                }
              />

              <StorySection
                story={experience.story}
                onNextSection={() =>
                  scrollToSection('emotions', 'Things left unspoken', 'story')
                }
              />

              <EmotionsSection
                emotions={experience.emotions}
                onNextSection={() =>
                  scrollToSection('proposal', 'One honest question', 'emotions')
                }
              />

              <ProposalReveal
                proposal={experience.proposal}
                onNextSection={() =>
                  scrollToSection('choice', 'Your choice', 'proposal')
                }
              />

              <ChoiceSection
                choice={experience.choice}
                onRevisitTop={() =>
                  scrollToSection('welcome', 'Read from the beginning', 'choice')
                }
                onOptionsDisplayed={() =>
                  trackVisitorEvent('response_options_displayed')
                }
                onSelectResponse={(option) =>
                  trackVisitorEvent('response_select', { response: option })
                }
                onButtonClick={(label, meta) => trackButtonClick(label, meta)}
                onContactClick={(channel) =>
                  trackVisitorEvent('contact_click', { channel })
                }
              />
            </main>

            <footer className="relative z-10 pb-10 text-center text-[11px] uppercase tracking-[0.2em] text-warm/40">
              {experience.siteTitle}
            </footer>
          </motion.div>
        </AnimatePresence>

        <LivePopupModal
          messageItem={activeLiveMessage}
          onDismiss={handleDismissLiveMessage}
        />
      </div>
    </MotionConfig>
  );
}
