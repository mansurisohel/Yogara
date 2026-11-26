import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api, { errorMessage } from '../services/api';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const steps = [
  {
    id: 'experience',
    question: 'What is your yoga experience?',
    type: 'single',
    options: [
      { value: 'beginner', label: 'Beginner', desc: 'New to yoga or less than 3 months' },
      { value: 'intermediate', label: 'Intermediate', desc: '3 months to 2 years of practice' },
      { value: 'advanced', label: 'Advanced', desc: 'More than 2 years of regular practice' },
    ],
  },
  {
    id: 'goals',
    question: 'What are your primary goals?',
    type: 'multi',
    maxSelect: 3,
    options: [
      { value: 'flexibility', label: 'Flexibility' },
      { value: 'mobility', label: 'Mobility' },
      { value: 'balance', label: 'Balance' },
      { value: 'relaxation', label: 'Relaxation' },
      { value: 'general_wellness', label: 'General Wellness' },
      { value: 'mindfulness', label: 'Mindfulness' },
      { value: 'strength', label: 'Strength' },
      { value: 'consistency', label: 'Better Consistency' },
    ],
  },
  {
    id: 'preferredDuration',
    question: 'How much time can you usually practice?',
    type: 'single',
    options: [
      { value: 10, label: '10 minutes', desc: 'Quick session' },
      { value: 15, label: '15 minutes', desc: 'Short practice' },
      { value: 20, label: '20 minutes', desc: 'Balanced session' },
      { value: 30, label: '30 minutes', desc: 'Full practice' },
      { value: 45, label: '45 minutes', desc: 'Extended session' },
      { value: 60, label: '60 minutes', desc: 'Complete practice' },
    ],
  },
  {
    id: 'preferredTime',
    question: 'When do you usually practice?',
    type: 'single',
    options: [
      { value: 'morning', label: 'Morning', desc: 'Before 10 AM' },
      { value: 'afternoon', label: 'Afternoon', desc: '10 AM – 5 PM' },
      { value: 'evening', label: 'Evening', desc: '5 PM – 9 PM' },
      { value: 'night', label: 'Night', desc: 'After 9 PM' },
      { value: 'flexible', label: 'Flexible', desc: 'Varies day to day' },
    ],
  },
  {
    id: 'environment',
    question: 'Where do you usually practice?',
    type: 'single',
    options: [
      { value: 'home', label: 'Home' },
      { value: 'office', label: 'Office' },
      { value: 'studio', label: 'Studio' },
      { value: 'gym', label: 'Gym' },
      { value: 'outdoor', label: 'Outdoor' },
      { value: 'hotel', label: 'Hotel / Travel' },
    ],
  },
  {
    id: 'sessionType',
    question: 'What type of sessions do you prefer?',
    type: 'single',
    options: [
      { value: 'mixed', label: 'Mixed / Variety', desc: 'A bit of everything' },
      { value: 'flexibility', label: 'Flexibility & Stretching' },
      { value: 'strength', label: 'Strength & Power' },
      { value: 'breathing', label: 'Breathing & Pranayama' },
      { value: 'meditation', label: 'Meditation & Mindfulness' },
      { value: 'relaxation', label: 'Relaxation & Restorative' },
    ],
  },
  {
    id: 'intensity',
    question: 'What intensity do you prefer?',
    type: 'single',
    options: [
      { value: 'gentle', label: 'Gentle', desc: 'Slow, relaxing, minimal effort' },
      { value: 'moderate', label: 'Moderate', desc: 'Balanced effort and challenge' },
      { value: 'intense', label: 'Intense', desc: 'Challenging, builds strength and endurance' },
    ],
  },
];

export default function AssessmentPage() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);

  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleSelect = (value) => {
    if (step.type === 'multi') {
      const current = answers[step.id] || [];
      if (current.includes(value)) {
        setAnswers({ ...answers, [step.id]: current.filter(v => v !== value) });
      } else if (!step.maxSelect || current.length < step.maxSelect) {
        setAnswers({ ...answers, [step.id]: [...current, value] });
      }
    } else {
      setAnswers({ ...answers, [step.id]: value });
    }
  };

  const isSelected = (value) => {
    if (step.type === 'multi') {
      return (answers[step.id] || []).includes(value);
    }
    return answers[step.id] === value;
  };

  const canProceed = step.type === 'multi'
    ? (answers[step.id]?.length || 0) > 0
    : answers[step.id] !== undefined;

  const [saveError, setSaveError] = useState('');

  const handleNext = async () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Submit assessment
      setLoading(true);
      setSaveError('');
      try {
        const { data } = await api.put('/api/users/me/assessment', answers);
        updateUser(data.data);
        navigate('/dashboard');
      } catch (err) {
        // Stay here: skipping ahead would bounce back to the assessment (it is not saved yet).
        console.error('Assessment save failed:', err);
        setSaveError(errorMessage(err, 'We could not save your answers. Please try again.'));
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Intro */}
      <header className="mb-8 text-center">
        <p className="eyebrow mb-2">Setting up</p>
        <h1 className="heading-display text-2xl text-body sm:text-3xl">Let’s shape your practice</h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-muted">
          A few quick questions so your first session already fits. You can change any of this later.
        </p>
      </header>

      {/* Progress */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted">
          <span>Step {currentStep + 1} of {steps.length}</span>
          <span className="font-mono">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-200 dark:bg-dark-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-400"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      <Card padding="lg">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="heading-display text-xl text-body sm:text-2xl">{step.question}</h2>
            {step.id === 'experience' && (
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Everyone starts at <strong className="font-semibold text-body">Level 1 · Beginner</strong>. Intermediate and Advanced unlock as you complete sessions, so we will build on whatever you tell us.
              </p>
            )}
            <p className="mb-6 mt-1.5 text-sm text-muted">
              {step.type === 'multi'
                ? `Choose up to ${step.maxSelect || 3}.`
                : 'Choose the one that fits best.'}
            </p>

            <div
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              role={step.type === 'single' ? 'radiogroup' : 'group'}
              aria-label={step.question}
            >
              {step.options.map((option) => {
                const selected = isSelected(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role={step.type === 'single' ? 'radio' : 'checkbox'}
                    aria-checked={selected}
                    onClick={() => handleSelect(option.value)}
                    className={`group flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all duration-200 ${
                      selected
                        ? 'border-primary-500 bg-primary-50 shadow-sm dark:border-primary-400 dark:bg-primary-500/15'
                        : 'border-app hover:border-primary-300 hover:bg-surface-100/60 dark:hover:border-primary-500/50 dark:hover:bg-dark-800/60'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center transition-all duration-200 ${
                        step.type === 'multi' ? 'rounded-md' : 'rounded-full'
                      } ${
                        selected
                          ? 'bg-primary-600 text-white dark:bg-primary-400 dark:text-dark-950'
                          : 'border-2 border-surface-300 dark:border-dark-600'
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-body">{option.label}</span>
                      {option.desc && (
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{option.desc}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </Card>

      {saveError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{saveError}</p>}

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <Button
          variant="ghost"
          icon={ChevronLeft}
          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
          disabled={currentStep === 0}
        >
          Back
        </Button>

        {/* Step dots */}
        <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
          {steps.map((s2, i) => (
            <span
              key={s2.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === currentStep
                  ? 'w-6 bg-primary-500'
                  : i < currentStep
                  ? 'w-1.5 bg-primary-300 dark:bg-primary-600'
                  : 'w-1.5 bg-surface-300 dark:bg-dark-700'
              }`}
            />
          ))}
        </div>

        <Button
          icon={currentStep === steps.length - 1 ? Check : ChevronRight}
          iconPosition="right"
          onClick={handleNext}
          disabled={!canProceed}
          loading={loading}
        >
          {currentStep === steps.length - 1 ? 'Complete' : 'Next'}
        </Button>
      </div>
    </div>
  );
}
