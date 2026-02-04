import React, { useMemo, useState } from 'react';
import { trackAction } from '../../utils/monitoring';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type {
  ExplorationProfile,
  AcademicInterest,
  Activity,
  StudyAbroadMotivation,
} from '../../types/ExplorationProfile.types';

interface InterestExplorationStepProps {
  onComplete: (explorationData: ExplorationProfile) => void;
  onSkip: () => void;
  profile: StudentProfile;
  country: 'US' | 'India';
}

const academicInterestOptions: Array<{
  value: AcademicInterest;
  label: string;
  emoji: string;
  description: string;
}> = [
  { value: 'science', label: 'Science & Discovery', emoji: '🔬', description: 'Biology, Chemistry, Physics, Research' },
  { value: 'technology', label: 'Technology', emoji: '💻', description: 'Coding, AI, Robotics, Cybersecurity' },
  { value: 'math', label: 'Math & Problem Solving', emoji: '📐', description: 'Calculus, Statistics, Logic' },
  { value: 'writing', label: 'Writing & Communication', emoji: '✍️', description: 'Journalism, Literature, Public Speaking' },
  { value: 'art', label: 'Art & Design', emoji: '🎨', description: 'Visual Arts, Graphic Design, Architecture' },
  { value: 'music', label: 'Music & Performance', emoji: '🎵', description: 'Instruments, Vocals, Theater' },
  { value: 'business', label: 'Business & Leadership', emoji: '📊', description: 'Entrepreneurship, Finance, Marketing' },
  { value: 'law', label: 'Law & Justice', emoji: '⚖️', description: 'Legal Studies, Policy, Debate' },
  { value: 'health', label: 'Healthcare', emoji: '🏥', description: 'Medicine, Nursing, Public Health' },
  { value: 'social', label: 'Social Sciences', emoji: '🌍', description: 'Psychology, Sociology, Anthropology' },
  { value: 'engineering', label: 'Engineering', emoji: '🔧', description: 'Mechanical, Civil, Electrical' },
  { value: 'environment', label: 'Environment', emoji: '🌱', description: 'Climate Science, Sustainability, Conservation' },
];

const campusVibeOptions: Array<{
  value: { environment: ExplorationProfile['campusEnvironment']; size: ExplorationProfile['campusSize'] };
  label: string;
  description: string;
}> = [
  {
    value: { environment: 'urban', size: 'large' },
    label: '🏙️ Big City Energy',
    description: 'Urban campus in a major city, endless things to do, diverse experiences',
  },
  {
    value: { environment: 'suburban', size: 'medium' },
    label: '🎓 College Town Charm',
    description: 'Classic campus feel, tight-knit community, school spirit',
  },
  {
    value: { environment: 'rural', size: 'small' },
    label: '🌲 Nature & Academics',
    description: 'Beautiful natural setting, close-knit classes, outdoor adventures',
  },
  {
    value: { environment: 'any', size: 'small' },
    label: '👥 Small & Personal',
    description: 'Know your professors by name, intimate class sizes, close relationships',
  },
];

const activityOptions: Array<{ value: Activity; label: string; emoji: string }> = [
  { value: 'sports', label: 'Sports & Fitness', emoji: '⚽' },
  { value: 'music', label: 'Music', emoji: '🎸' },
  { value: 'theater', label: 'Theater & Drama', emoji: '🎭' },
  { value: 'robotics', label: 'Robotics & Tech Clubs', emoji: '🤖' },
  { value: 'debate', label: 'Debate & Speech', emoji: '🎤' },
  { value: 'volunteering', label: 'Volunteering', emoji: '🤝' },
  { value: 'gaming', label: 'Gaming', emoji: '🎮' },
  { value: 'coding', label: 'Coding Projects', emoji: '👨‍💻' },
  { value: 'art', label: 'Art & Crafts', emoji: '🖌️' },
  { value: 'writing', label: 'Writing & Blogging', emoji: '📝' },
  { value: 'student_gov', label: 'Student Government', emoji: '🏛️' },
  { value: 'research', label: 'Research', emoji: '🔍' },
  { value: 'entrepreneurship', label: 'Entrepreneurship', emoji: '💡' },
  { value: 'outdoors', label: 'Outdoor Adventures', emoji: '🏕️' },
];

const careerSuggestions = [
  'Doctor', 'Engineer', 'Entrepreneur', 'Lawyer', 'Artist',
  'Scientist', 'Teacher', 'Writer', 'Athlete', 'Designer',
  'Musician', 'Developer', 'Analyst', 'Consultant',
];

const studyAbroadMotivations: Array<{ value: StudyAbroadMotivation; label: string; emoji: string }> = [
  { value: 'education_quality', label: 'World-class education', emoji: '🎓' },
  { value: 'career', label: 'Better career opportunities', emoji: '💼' },
  { value: 'research', label: 'Research opportunities', emoji: '🔬' },
  { value: 'experience', label: 'International experience', emoji: '🌎' },
  { value: 'specific_program', label: 'Specific program/major', emoji: '📚' },
  { value: 'family', label: 'Family abroad', emoji: '👨‍👩‍👧' },
];

const MAX_INTERESTS = 5;

const inferLearningStyle = (
  interests: string[],
  activities: string[]
): ExplorationProfile['learningStyle'] => {
  const handsOn = ['engineering', 'robotics', 'sports', 'coding', 'research'];
  const theoretical = ['math', 'science', 'law', 'social'];
  const creative = ['art', 'music', 'writing', 'theater', 'design'];

  const combined = [...interests, ...activities];
  const handsOnCount = combined.filter((item) => handsOn.some((h) => item.includes(h))).length;
  const theoreticalCount = combined.filter((item) => theoretical.some((t) => item.includes(t))).length;
  const creativeCount = combined.filter((item) => creative.some((c) => item.includes(c))).length;

  if (handsOnCount > theoreticalCount && handsOnCount > creativeCount) return 'hands-on';
  if (theoreticalCount > handsOnCount && theoreticalCount > creativeCount) return 'theoretical';
  if (creativeCount > handsOnCount && creativeCount > theoreticalCount) return 'creative';
  return 'mixed';
};

export default function InterestExplorationStep({
  onComplete,
  onSkip,
  profile,
  country,
}: InterestExplorationStepProps) {
  const [step, setStep] = useState(1);
  const [academicInterests, setAcademicInterests] = useState<AcademicInterest[]>([]);
  const [campusEnvironment, setCampusEnvironment] = useState<ExplorationProfile['campusEnvironment']>('any');
  const [campusSize, setCampusSize] = useState<ExplorationProfile['campusSize']>('any');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [careerCuriosity, setCareerCuriosity] = useState<string[]>([]);
  const [careerInput, setCareerInput] = useState('');
  const [studyAbroadMotivation, setStudyAbroadMotivation] = useState<StudyAbroadMotivation[]>([]);

  const progressPercent = useMemo(() => (step / 4) * 100, [step]);
  const isIndia = country === 'India';

  const toggleItem = <T extends string>(
    value: T,
    list: T[],
    setList: (items: T[]) => void,
    max?: number
  ) => {
    if (list.includes(value)) {
      setList(list.filter((item) => item !== value));
      return;
    }
    if (max && list.length >= max) {
      return;
    }
    setList([...list, value]);
  };

  const handleAddCareer = () => {
    const trimmed = careerInput.trim();
    if (!trimmed || careerCuriosity.includes(trimmed)) return;
    setCareerCuriosity([...careerCuriosity, trimmed]);
    setCareerInput('');
  };

  const handleComplete = () => {
    const explorationProfile: ExplorationProfile = {
      academicInterests,
      campusEnvironment,
      campusSize,
      activities,
      careerCuriosity,
      learningStyle: inferLearningStyle(academicInterests, activities),
      studyAbroadMotivation: isIndia ? studyAbroadMotivation : undefined,
      completedAt: new Date().toISOString(),
      version: 1,
    };

    trackAction('exploration_complete', {
      grade: profile.grade,
      country,
      interestCount: academicInterests.length,
      activityCount: activities.length,
    });

    onComplete(explorationProfile);
  };

  return (
    <div className="space-y-6" data-testid={`interest-step-${step}`}>
      <div>
        <div className="text-sm text-white/60 mb-2">
          Step {step} of 4
        </div>
        <div className="w-full bg-white/10 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">What subjects light you up?</h2>
          <p className="text-white/70 text-sm">Pick up to {MAX_INTERESTS}. No pressure, just exploring.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {academicInterestOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleItem(option.value, academicInterests, setAcademicInterests, MAX_INTERESTS)}
                data-testid={`interest-academic-${option.value}`}
                className={`p-4 rounded-xl text-left border transition-all duration-200 ${
                  academicInterests.includes(option.value)
                    ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-purple-400 shadow-lg'
                    : 'bg-white/10 border-white/20 hover:bg-white/15'
                }`}
              >
                <div className="text-2xl mb-2">{option.emoji}</div>
                <div className="text-white font-medium">{option.label}</div>
                <div className="text-white/60 text-xs mt-1">{option.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">What kind of campus sounds exciting?</h2>
          <p className="text-white/70 text-sm">Pick the vibe that feels right.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {campusVibeOptions.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => {
                  setCampusEnvironment(option.value.environment);
                  setCampusSize(option.value.size);
                }}
                data-testid={`interest-campus-${option.value.environment}-${option.value.size}`}
                className={`p-4 rounded-xl text-left border transition-all duration-200 ${
                  campusEnvironment === option.value.environment && campusSize === option.value.size
                    ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-blue-400 shadow-lg'
                    : 'bg-white/10 border-white/20 hover:bg-white/15'
                }`}
              >
                <div className="text-white font-medium">{option.label}</div>
                <div className="text-white/60 text-xs mt-1">{option.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">What do you enjoy outside of class?</h2>
          <p className="text-white/70 text-sm">Pick all that apply.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {activityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleItem(option.value, activities, setActivities)}
                data-testid={`interest-activity-${option.value}`}
                className={`p-3 rounded-xl text-center border transition-all duration-200 ${
                  activities.includes(option.value)
                    ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-purple-400 shadow-lg'
                    : 'bg-white/10 border-white/20 hover:bg-white/15'
                }`}
              >
                <div className="text-xl mb-1">{option.emoji}</div>
                <div className="text-white text-xs">{option.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Any careers you're curious about?</h2>
          <p className="text-white/70 text-sm">No pressure. You can leave this blank.</p>

          <div className="flex gap-2">
            <input
              value={careerInput}
              onChange={(e) => setCareerInput(e.target.value)}
              placeholder="Type a career (optional)"
              data-testid="interest-career-input"
              className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="button"
              onClick={handleAddCareer}
              data-testid="interest-career-add"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
            >
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {careerSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => toggleItem(suggestion, careerCuriosity, setCareerCuriosity)}
                data-testid={`interest-career-${suggestion}`}
                className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                  careerCuriosity.includes(suggestion)
                    ? 'bg-purple-500/30 border-purple-400 text-white'
                    : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/20'
                }`}
              >
                {suggestion}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCareerCuriosity([])}
              data-testid="interest-career-none"
              className="px-3 py-1 rounded-full text-xs border border-white/20 text-white/60 hover:bg-white/20"
            >
              I have no idea yet
            </button>
          </div>

          {isIndia && (
            <div className="mt-4 p-4 bg-blue-500/20 border border-blue-500/30 rounded-xl">
              <h3 className="font-medium text-blue-200 mb-2">
                Why are you interested in studying in the US?
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {studyAbroadMotivations.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleItem(option.value, studyAbroadMotivation, setStudyAbroadMotivation)}
                    data-testid={`interest-india-${option.value}`}
                    className={`p-3 rounded-xl text-left border transition-all duration-200 ${
                      studyAbroadMotivation.includes(option.value)
                        ? 'bg-blue-500/30 border-blue-400'
                        : 'bg-white/10 border-white/20 hover:bg-white/15'
                    }`}
                  >
                    <div className="text-sm text-white font-medium">
                      {option.emoji} {option.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-between pt-4">
        <button
          type="button"
          onClick={step === 1 ? onSkip : () => setStep(step - 1)}
          data-testid="interest-back"
          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          {step === 1 ? 'Skip for Now' : 'Back'}
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            data-testid="interest-next"
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white font-medium transition-colors"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            onClick={handleComplete}
            data-testid="interest-complete"
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-colors font-medium"
          >
            Complete Exploration
          </button>
        )}
      </div>
    </div>
  );
}
