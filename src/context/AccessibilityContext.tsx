import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type SupportedLanguage = 'en' | 'te';
export type TextSizeScale = 'normal' | 'large' | 'xlarge';

const TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    'nav.services': 'Services',
    'nav.assistant': 'AI Assistant',
    'nav.tracker': 'Tracker',
    'nav.about': 'About',
    'nav.help': 'Help',
    'nav.portal': 'Citizen Portal',
    'nav.openPortal': 'Open Portal',
    'ws.dashboard': 'Citizen Dashboard',
    'ws.passport': 'Citizen Passport',
    'ws.notifications': 'Smart Notifications',
    'ws.guidance': 'Smart Guidance',
    'ws.grievances': 'Grievance Redressal',
    'ws.appointments': 'Desk Appointments',
    'ws.knowledge': 'Knowledge Hub',
    'ws.simulator': 'Impact Simulator',
    'ws.feedback': 'Citizen Feedback',
    'ws.analytics': 'Gov Analytics',
    'a11y.title': 'Accessibility & Language',
    'a11y.subtitle': 'Customize display contrast, text size, language, and voice readout.',
    'a11y.language': 'Interface Language',
    'a11y.textSize': 'Text Size',
    'a11y.highContrast': 'High Contrast Mode',
    'a11y.readAloud': 'Test Voice Readout',
    'a11y.reset': 'Reset Preferences',
  },
  te: {
    'nav.services': 'సేవలు',
    'nav.assistant': 'AI సహాయకుడు',
    'nav.tracker': 'ట్రాకర్',
    'nav.about': 'గురించి',
    'nav.help': 'సహాయం',
    'nav.portal': 'పౌర పోర్టల్',
    'nav.openPortal': 'పోర్టల్ తెరువు',
    'ws.dashboard': 'పౌర డ్యాష్‌బోర్డ్',
    'ws.passport': 'సిటిజన్ పాస్‌పోర్ట్',
    'ws.notifications': 'స్మార్ట్ నోటిఫికేషన్లు',
    'ws.guidance': 'స్మార్ట్ మార్గదర్శి',
    'ws.grievances': 'ఫిర్యాదుల పరిష్కారం',
    'ws.appointments': 'అపాయింట్‌మెంట్లు',
    'ws.knowledge': 'నాలెడ్జ్ హబ్',
    'ws.simulator': 'ప్రభావ సిమ్యులేటర్',
    'ws.feedback': 'పౌర అభిప్రాయం',
    'ws.analytics': 'ప్రభుత్వ విశ్లేషణలు',
    'a11y.title': 'యాక్సెసిబిలిటీ & భాష',
    'a11y.subtitle': 'అక్షరాల పరిమాణం, హై కాంట్రాస్ట్, భాష మరియు వాయిస్ సదుపాయాలను ఎంచుకోండి.',
    'a11y.language': 'ఇంటర్‌ఫేస్ భాష',
    'a11y.textSize': 'అక్షరాల పరిమాణం',
    'a11y.highContrast': 'హై కాంట్రాస్ట్ మోడ్',
    'a11y.readAloud': 'వాయిస్ పరీక్షించండి',
    'a11y.reset': 'సాధారణ స్థితికి మార్చండి',
  },
};

interface AccessibilityContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  textSize: TextSizeScale;
  setTextSize: (size: TextSizeScale) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  t: (key: string, fallback?: string) => string;
  speakText: (text: string, overrideLang?: SupportedLanguage) => void;
  stopSpeaking: () => void;
  supportsTts: boolean;
  supportsSpeechInput: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [textSize, setTextSize] = useState<TextSizeScale>('normal');
  const [highContrast, setHighContrast] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const supportsTts = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supportsSpeechInput =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('text-scale-large', 'text-scale-xlarge');
    if (textSize === 'large') root.classList.add('text-scale-large');
    if (textSize === 'xlarge') root.classList.add('text-scale-xlarge');
  }, [textSize]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.lang = language === 'te' ? 'te' : 'en';
  }, [language]);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [language],
  );

  const speakText = useCallback(
    (text: string, overrideLang?: SupportedLanguage) => {
      if (!supportsTts || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = (overrideLang || language) === 'te' ? 'te-IN' : 'en-IN';
      window.speechSynthesis.speak(utter);
    },
    [language, supportsTts],
  );

  const stopSpeaking = useCallback(() => {
    if (supportsTts) {
      window.speechSynthesis.cancel();
    }
  }, [supportsTts]);

  return (
    <AccessibilityContext.Provider
      value={{
        language,
        setLanguage,
        textSize,
        setTextSize,
        highContrast,
        setHighContrast,
        drawerOpen,
        setDrawerOpen,
        t,
        speakText,
        stopSpeaking,
        supportsTts,
        supportsSpeechInput,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
