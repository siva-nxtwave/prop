import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { ambientAudio } from './audio/ambientAudio';
import AmbientControls from './components/AmbientControls';
import ChoiceSection from './components/ChoiceSection';
import CinematicWelcome from './components/CinematicWelcome';
import EmotionsSection from './components/EmotionsSection';
import NameGate from './components/NameGate';
import ProgressRail from './components/ProgressRail';
import ProposalReveal from './components/ProposalReveal';
import StarfieldBackground from './components/StarfieldBackground';
import StorySection from './components/StorySection';
import { letterConfig } from './config/letterConfig';
import {
  getExperienceForUser,
  resetLetterSession,
  verifyVisitorName,
} from './services/letterAccess';

const CHAPTER_IDS = ['welcome', 'story', 'emotions', 'proposal', 'choice'];

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  const [activeUsername, setActiveUsername] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeSection, setActiveSection] = useState('welcome');

  const experience = getExperienceForUser(activeUsername);
  const gateConfig = letterConfig.neutralGate;

  const lockWebsite = useCallback(() => {
    ambientAudio.stop();
    setSoundEnabled(false);
    resetLetterSession();
    setActiveUsername('');
    setActiveSection('welcome');
    setUnlocked(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Keep page title, theme color, and background completely neutral until unlocked
  useEffect(() => {
    document.title = unlocked ? experience.siteTitle : gateConfig.pageTitle;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', unlocked ? '#080D1B' : '#f8fafc');
    }
  }, [unlocked, experience.siteTitle, gateConfig.pageTitle]);

  useEffect(() => {
    // Always start locked and clear any leftover session state on load
    resetLetterSession();

    const handlePopState = () => {
      lockWebsite();
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        lockWebsite();
      }
    };

    const handlePageLeave = () => {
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
  }, [lockWebsite]);

  useEffect(() => {
    if (!unlocked) return undefined;

    const observers = [];
    for (const id of CHAPTER_IDS) {
      const element = document.getElementById(id);
      if (!element) continue;

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(id);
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
  }, [unlocked]);

  const handleToggleSound = async () => {
    const playing = await ambientAudio.toggle();
    setSoundEnabled(playing);
  };

  const handleVerifyName = (enteredName) => {
    const result = verifyVisitorName(enteredName);
    if (result.verified) {
      if (!window.history.state?.letterUnlocked) {
        window.history.pushState({ letterUnlocked: true }, '');
      }
      setActiveUsername(result.username || result.experience.displayName);
      setUnlocked(true);
      setActiveSection('welcome');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    return result;
  };

  const handleResetGate = () => {
    lockWebsite();
  };

  const scrollToSection = (sectionId) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!unlocked) {
    return <NameGate gateConfig={gateConfig} onSubmitName={handleVerifyName} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100dvh] bg-obsidian text-warm selection:bg-rose/30 selection:text-warm">
        <StarfieldBackground
          intensity={activeSection === 'proposal' ? 'radiant' : 'calm'}
        />

        <AmbientControls
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          isUnlocked
          onResetGate={handleResetGate}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key="story-experience"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 pb-20 lg:pb-12"
          >
            <ProgressRail
              activeSection={activeSection}
              onNavigate={scrollToSection}
            />

            <main>
              <CinematicWelcome
                displayName={experience.displayName}
                welcome={experience.welcome}
                onContinue={() => scrollToSection('story')}
              />

              <StorySection
                story={experience.story}
                onNextSection={() => scrollToSection('emotions')}
              />

              <EmotionsSection
                emotions={experience.emotions}
                onNextSection={() => scrollToSection('proposal')}
              />

              <ProposalReveal
                proposal={experience.proposal}
                onNextSection={() => scrollToSection('choice')}
              />

              <ChoiceSection
                choice={experience.choice}
                onRevisitTop={() => scrollToSection('welcome')}
              />
            </main>

            <footer className="relative z-10 pb-8 text-center text-[11px] uppercase tracking-[0.2em] text-warm/30">
              {experience.siteTitle}
            </footer>
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
