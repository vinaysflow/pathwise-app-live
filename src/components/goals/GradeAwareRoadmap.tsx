import React from 'react';
import type { ValidationResult } from '../../types/ValidationResult.types';

interface GradeAwareRoadmapProps {
  results: ValidationResult[];
  grade: string;
  country: 'US' | 'India';
  onSave: () => void;
  onBack: () => void;
}

function YearCard({
  year,
  milestones,
  isCurrentYear
}: {
  year: string;
  milestones: string[];
  isCurrentYear: boolean;
}) {
  return (
    <div
      className={`ml-8 mb-6 p-4 rounded-xl ${
        isCurrentYear
          ? 'bg-purple-500/20 border border-purple-500/30'
          : 'bg-white/5 border border-white/10'
      }`}
    >
      <div className="flex items-center gap-2 mb-3">
        <div
          className={`w-3 h-3 rounded-full ${
            isCurrentYear ? 'bg-purple-500' : 'bg-white/30'
          }`}
        />
        <h4
          className={`font-semibold ${
            isCurrentYear ? 'text-purple-300' : 'text-white/70'
          }`}
        >
          {year}
          {isCurrentYear && (
            <span className="ml-2 text-xs bg-purple-500 px-2 py-0.5 rounded-full">
              NOW
            </span>
          )}
        </h4>
      </div>
      <ul className="space-y-2 ml-5">
        {milestones.map((milestone, i) => (
          <li key={i} className="text-white/80 text-sm flex items-start gap-2">
            <span className="text-purple-400">•</span>
            {milestone}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionItem({
  action
}: {
  action: { title: string; description: string; priority: string };
}) {
  const priorityStyles = {
    high: 'border-red-500/30 bg-red-500/10',
    medium: 'border-yellow-500/30 bg-yellow-500/10',
    low: 'border-green-500/30 bg-green-500/10'
  };

  return (
    <div
      className={`p-3 rounded-lg border ${
        priorityStyles[action.priority as keyof typeof priorityStyles] ||
        priorityStyles.medium
      }`}
    >
      <div className="font-medium text-sm">{action.title}</div>
      <div className="text-xs text-white/60 mt-1">{action.description}</div>
    </div>
  );
}

function DeadlineItem({
  deadline
}: {
  deadline: { date: string; item: string; urgent: boolean };
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
          deadline.urgent
            ? 'bg-red-500/20 text-red-300'
            : 'bg-blue-500/20 text-blue-300'
        }`}
      >
        {deadline.date}
      </div>
      <div className="text-sm">{deadline.item}</div>
    </div>
  );
}

function MilestoneItem({
  milestone
}: {
  milestone: { description: string; dueDate?: string };
}) {
  return (
    <div className="flex items-start gap-3 p-3 bg-white/5 rounded-lg">
      <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5" />
      <div>
        <div className="text-sm">{milestone.description}</div>
        {milestone.dueDate && (
          <div className="text-xs text-white/50 mt-1">
            Due: {milestone.dueDate}
          </div>
        )}
      </div>
    </div>
  );
}

function IndiaTimeline() {
  const indiaDeadlines = [
    {
      date: 'Spring (Class 11)',
      item: 'Take TOEFL/IELTS - allows time for retake if needed',
      urgent: true
    },
    {
      date: 'Summer (after Class 11)',
      item: 'Take SAT - most Indian students take between Class 11 and 12',
      urgent: true
    },
    {
      date: 'August-September',
      item: 'Start credential evaluation (WES/ECE) - takes 4-6 weeks',
      urgent: false
    },
    {
      date: 'September-October',
      item: 'Gather financial documents - bank statements, affidavit, sponsor letters',
      urgent: false
    },
    {
      date: 'November 1',
      item: 'Early Decision/Early Action deadlines',
      urgent: true
    },
    {
      date: 'January 1-15',
      item: 'Regular Decision deadlines for most schools',
      urgent: true
    },
    {
      date: 'March-April',
      item: 'Decisions released, compare financial aid packages',
      urgent: false
    },
    {
      date: 'May 1',
      item: 'Commit to school, pay deposit',
      urgent: true
    },
    {
      date: 'May-July',
      item: 'Receive I-20, apply for F-1 visa',
      urgent: true
    }
  ];

  return (
    <div className="space-y-3">
      {indiaDeadlines.map((item, i) => (
        <div key={i} className="flex items-start gap-3">
          <div
            className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
              item.urgent
                ? 'bg-red-500/20 text-red-300'
                : 'bg-blue-500/20 text-blue-300'
            }`}
          >
            {item.date}
          </div>
          <div className="text-sm text-white/80">{item.item}</div>
        </div>
      ))}
    </div>
  );
}

function FourYearJourney({
  results,
  country
}: {
  results: ValidationResult[];
  country: 'US' | 'India';
}) {
  const school = results[0]?.school;
  const isIndia = country === 'India';

  const yearlyMilestones: Record<string, string[]> = {
    'Freshman Year (Now)': [
      'Build strong study habits and time management skills',
      'Explore different clubs and activities to find your interests',
      'Maintain good grades - your GPA starts counting now',
      "Get to know your teachers - you'll need recommendations later",
      ...(isIndia ? ['Start building English reading and writing skills'] : [])
    ],
    'Sophomore Year': [
      'Take more challenging courses if available (Honors, Pre-AP)',
      'Deepen involvement in 2-3 activities you care about',
      'Take PSAT for practice and National Merit eligibility',
      'Start thinking about potential majors and careers',
      ...(isIndia
        ? ['Begin TOEFL/IELTS preparation', 'Research SAT test dates in India']
        : [])
    ],
    'Junior Year': [
      'Take SAT/ACT (can retake senior year if needed)',
      'Research colleges and visit campuses if possible',
      'Take leadership roles in your activities',
      'Build relationships with teachers for recommendations',
      ...(isIndia
        ? [
            'Take TOEFL/IELTS by spring',
            'Start gathering financial documentation',
            'Research credential evaluation requirements'
          ]
        : [])
    ],
    'Senior Year': [
      'Finalize college list with reach/match/safety balance',
      'Write compelling essays that tell your story',
      'Submit applications before deadlines',
      'Apply for financial aid and scholarships',
      ...(isIndia
        ? [
            'Complete WES/ECE credential evaluation',
            'Prepare visa documents after admission',
            'Attend visa interview'
          ]
        : [])
    ]
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold mb-2">
          Your 4-Year Journey to {school?.name || 'Your Dream School'}
        </h2>
        <p className="text-white/70">
          Starting early is a huge advantage! Here's how to build toward your goal
          over the next four years.
          {isIndia &&
            " As an Indian student applying to US universities, you have some additional steps - we've got you covered."}
        </p>
      </div>

      <div className="relative">
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-pink-500 to-blue-500" />

        {Object.entries(yearlyMilestones).map(([year, milestones], index) => (
          <YearCard
            key={year}
            year={year}
            milestones={milestones}
            isCurrentYear={index === 0}
          />
        ))}
      </div>

      <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">💪</span>
          <span className="font-semibold text-green-300">
            You're Ahead of the Game
          </span>
        </div>
        <p className="text-sm text-white/70">
          Most students don't start thinking about college until junior year. By
          planning now, you have time to explore, build skills, and create a strong
          application.
        </p>
      </div>
    </div>
  );
}

function BuildingFoundation({
  results,
  country
}: {
  results: ValidationResult[];
  country: 'US' | 'India';
}) {
  const isIndia = country === 'India';
  const school = results[0]?.school;

  const thisYearActions = [
    {
      title: 'Course Selection',
      description: 'Choose challenging courses for junior year (AP, Honors, IB)',
      priority: 'high'
    },
    {
      title: 'Activity Depth',
      description: 'Focus on 2-3 activities and take on more responsibility',
      priority: 'high'
    },
    {
      title: 'PSAT Preparation',
      description: 'Take PSAT in October for practice and National Merit',
      priority: 'medium'
    },
    {
      title: 'Teacher Relationships',
      description:
        'Build connections with teachers who can write strong recommendations',
      priority: 'medium'
    },
    ...(isIndia
      ? [
          {
            title: 'English Proficiency',
            description:
              'Start TOEFL/IELTS prep - aim to take test by end of Class 11',
            priority: 'high'
          },
          {
            title: 'SAT Planning',
            description: 'Register for SAT test dates, begin content review',
            priority: 'medium'
          }
        ]
      : [])
  ];

  const nextYearPreview = [
    'Take SAT/ACT (spring of junior year ideal)',
    'Begin college research in earnest',
    'Request recommendation letters',
    'Start brainstorming essay topics',
    ...(isIndia
      ? [
          'Take TOEFL/IELTS',
          'Begin financial documentation process',
          'Research credential evaluation timeline'
        ]
      : [])
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold mb-2">Building Your Foundation</h2>
        <p className="text-white/70">
          Sophomore year is about building. The choices you make now open doors
          later, including at {school?.name || 'your target schools'}.
        </p>
      </div>

      <div className="p-6 rounded-xl bg-purple-500/10 border border-purple-500/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <span>📅</span> This Year's Priority Actions
        </h3>
        <div className="space-y-3">
          {thisYearActions.map((action, i) => (
            <ActionItem key={i} action={action} />
          ))}
        </div>
      </div>

      <div className="p-6 rounded-xl bg-white/5 border border-white/10">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <span>🔮</span> Looking Ahead to Junior Year
        </h3>
        <ul className="space-y-2 text-white/70">
          {nextYearPreview.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <span className="text-blue-400">→</span> {item}
            </li>
          ))}
        </ul>
      </div>

      {isIndia && (
        <div className="p-6 rounded-xl bg-orange-500/10 border border-orange-500/30">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span>🇮🇳</span> India-Specific Planning
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <span className="text-orange-400">📝</span>
              <div>
                <strong>Class 10 Boards:</strong> Strong board results matter for
                US applications. Focus on doing your best this year.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-orange-400">🗣️</span>
              <div>
                <strong>English Proficiency:</strong> Start TOEFL/IELTS prep now.
                Most students need 3-6 months of dedicated practice.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-orange-400">💰</span>
              <div>
                <strong>Financial Planning:</strong> Discuss study abroad finances
                with your family. US education costs ₹25-60 lakhs/year depending
                on aid.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ApplicationRoadmap({
  results,
  country
}: {
  results: ValidationResult[];
  country: 'US' | 'India';
}) {
  const isIndia = country === 'India';
  const school = results[0]?.school;
  const actionPlanItems = results[0]?.actionPlan?.milestones || [];

  const deadlines = [
    {
      date: 'Spring',
      item: 'Take SAT/ACT (allows retake in fall if needed)',
      urgent: true
    },
    {
      date: 'Summer',
      item: 'Finalize college list, start essay drafts',
      urgent: false
    },
    {
      date: 'September',
      item: 'Request recommendation letters from teachers',
      urgent: true
    },
    {
      date: 'October',
      item: 'Finalize essays, complete Common App profile',
      urgent: true
    },
    { date: 'November 1', item: 'Early Decision/Early Action deadlines', urgent: true },
    { date: 'November 15', item: 'UC application deadline', urgent: true },
    { date: 'January 1-15', item: 'Regular Decision deadlines', urgent: true }
  ];

  const milestones = actionPlanItems.slice(0, 5).map((item) => ({
    description: item.description || item.title,
    dueDate: item.dueDate
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold mb-2">
          Your {school?.name || 'Application'} Roadmap
        </h2>
        <p className="text-white/70">
          Junior year is strategy time. Here's your timeline to build a competitive
          application.
        </p>
      </div>

      <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <span>⏰</span> Key Deadlines
        </h3>
        <div className="space-y-3">
          {deadlines.map((deadline, i) => (
            <DeadlineItem key={i} deadline={deadline} />
          ))}
        </div>
      </div>

      {isIndia && (
        <div className="p-6 rounded-xl bg-orange-500/10 border border-orange-500/30">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span>🇮🇳</span> India-Specific Timeline
          </h3>
          <IndiaTimeline />
        </div>
      )}

      {milestones.length > 0 && (
        <div className="p-6 rounded-xl bg-purple-500/10 border border-purple-500/30">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span>📋</span> Your Personalized Action Plan
          </h3>
          <div className="space-y-3">
            {milestones.map((milestone, i) => (
              <MilestoneItem key={i} milestone={milestone} />
            ))}
          </div>
        </div>
      )}

      <div className="p-6 rounded-xl bg-blue-500/10 border border-blue-500/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <span>💡</span> Strategic Tips for {school?.name || 'Competitive Schools'}
        </h3>
        <ul className="space-y-2 text-sm text-white/80">
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span>
              Apply Early Decision if {school?.name || 'this school'} is your clear
              top choice - it shows commitment and often has higher acceptance rates
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span>
              Your essays should tell stories that grades can't - focus on growth,
              passion, and authentic experiences
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span>
              Quality over quantity in activities - deep involvement in 2-3 areas
              beats shallow participation in 10
            </span>
          </li>
          {isIndia && (
            <li className="flex items-start gap-2">
              <span className="text-orange-400">•</span>
              <span>
                Many US schools meet full demonstrated need for international
                students - research each school's financial aid policies
              </span>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

export default function GradeAwareRoadmap({
  results,
  grade,
  country,
  onSave,
  onBack
}: GradeAwareRoadmapProps) {
  const normalizedGrade = grade?.toLowerCase();
  const isNinth = normalizedGrade === '9th';
  const isTenth = normalizedGrade === '10th';
  const isEleventh = normalizedGrade === '11th';

  return (
    <div className="space-y-6">
      {isNinth && <FourYearJourney results={results} country={country} />}
      {isTenth && <BuildingFoundation results={results} country={country} />}
      {isEleventh && <ApplicationRoadmap results={results} country={country} />}

      <div className="p-6 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30">
        <h3 className="font-semibold mb-2">Ready to Start Your Journey?</h3>
        <p className="text-white/70 text-sm mb-4">
          Save this goal to track your progress, get reminders, and see your roadmap
          anytime.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          >
            ← Back to Validation
          </button>
          <button
            onClick={onSave}
            className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-medium transition-colors"
            data-testid="roadmap-save"
          >
            Save Goal & Start Tracking
          </button>
        </div>
      </div>
    </div>
  );
}
