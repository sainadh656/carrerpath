// src/components/Onboarding.jsx
import { useState } from 'react';
import { Sparkles, ChevronRight, RotateCwFadingClock } from 'lucide-react';
import { useEffect } from 'react';

const STEPS = {
  1: {
    title: 'What interests you the most?',
    subtitle: 'Select all that apply',
    field: 'interests',
    activeClass: 'border-blue-500 bg-blue-50 shadow-lg',
    hoverClass: 'border-[var(--border)] hover:border-blue-300 hover:bg-blue-50/50',
    options: [
      { id: 'coding', label: 'Coding & Programming', icon: '💻' },
      { id: 'design', label: 'Design & Creativity', icon: '🎨' },
      { id: 'data', label: 'Data & Analytics', icon: '📊' },
      { id: 'business', label: 'Business & Management', icon: '💼' },
      { id: 'science', label: 'Science & Research', icon: '🔬' },
      { id: 'medicine', label: 'Healthcare & Medicine', icon: '⚕️' },
    ],
  },
  2: {
    title: 'What are your core strengths?',
    subtitle: 'Choose your top strengths',
    field: 'strengths',
    activeClass: 'border-purple-500 bg-purple-50 shadow-lg',
    hoverClass: 'border-[var(--border)] hover:border-purple-300 hover:bg-purple-50/50',
    options: [
      { id: 'logical', label: 'Logical Thinking', icon: '🧠' },
      { id: 'creative', label: 'Creative Problem Solving', icon: '✨' },
      { id: 'communication', label: 'Communication', icon: '💬' },
      { id: 'leadership', label: 'Leadership', icon: '👑' },
      { id: 'technical', label: 'Technical Skills', icon: '⚙️' },
      { id: 'analytical', label: 'Analytical Skills', icon: '📈' },
    ],
  },
  3: {
    title: 'Which career paths interest you?',
    subtitle: 'Select your preferred options',
    field: 'preferredCareers',
    activeClass: 'border-green-500 bg-green-50 shadow-lg',
    hoverClass: 'border-[var(--border)] hover:border-green-300 hover:bg-green-50/50',
    options: [
      { id: 'Software Engineering', label: 'Software Engineering', icon: '💻' },
      { id: 'Data Science', label: 'Data Science', icon: '📊' },
      { id: 'Product Design', label: 'Product Design', icon: '🎨' },
      { id: 'Medicine', label: 'Medicine', icon: '⚕️' },
      { id: 'Business & Management', icon: '💼' },
      { id: 'Civil Services', label: 'Civil Services', icon: '🏛️' },
    ],
  },
};

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [selections, setSelections] = useState({
    interests: [],
    strengths: [],
    preferredCareers: [],
  });

  const current = STEPS[step];
  const selectedList = selections[current.field];
  const canProceed = selectedList.length > 0;

  const toggleOption = (optionId) => {
    setSelections((prev) => {
      const list = prev[current.field];
      const nextList = list.includes(optionId)
        ? list.filter((item) => item !== optionId)
        : [...list, optionId];
      return { ...prev, [current.field]: nextList };
    });
  };

  const handleNext = () => {
    if (!canProceed) return;
    if (step < 3) {
      setStep((s) => s + 1);
    } else {
      onComplete?.(selections);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-8 text-white">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles className="w-8 h-8" />
            <h1 className="text-3xl">Let&apos;s Get Started!</h1>
          </div>
          <p className="text-blue-100">
            Help us understand you better so we can create your personalized career roadmap
          </p>
          <div className="flex items-center gap-2 mt-6">
            {[1, 2, 3].map((num) => (
              <div
                key={num}
                className={`flex-1 h-2 rounded-full transition-all duration-300 ${
                  num <= step ? 'bg-white' : 'bg-white/30'
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-blue-100 mt-2">Step {step} of 3</p>
        </div>

        <div className="p-8">
          <h2 className="mb-2">{current.title}</h2>
          <p className="text-[var(--muted-foreground)] mb-6">{current.subtitle}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {current.options.map((opt) => {
              const isSelected = selectedList.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={`p-5 rounded-xl border-2 text-left transition-all duration-200 ${
                    isSelected ? current.activeClass : current.hoverClass
                  }`}
                >
                  <div className="text-3xl mb-2">{opt.icon}</div>
                  <h4>{opt.label}</h4>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-8 bg-gray-50 border-t border-[var(--border)] flex items-center justify-between">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-6 py-3 border border-[var(--border)] rounded-xl hover:bg-white transition-colors"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={handleNext}
            disabled={!canProceed}
            className={`ml-auto flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-200 ${
              canProceed
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <span>{step === 3 ? 'Generate My Roadmap' : 'Next'}</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

