import type { School } from '../types/School.types';
import type {
  GapAnalysis,
  GradeAwareMessage,
  GradeMessaging
} from '../types/ValidationResult.types';

/**
 * Get grade-specific messaging for the choice point and flow
 */
export function getGradeMessaging(grade: string, country: 'US' | 'India'): GradeMessaging {
  const isIndia = country === 'India';

  switch (grade) {
    case '6th':
      return {
        choiceHeadline: "Let's explore what you enjoy learning",
        choiceSubtext: isIndia
          ? "This is a great time to build study habits and try different activities."
          : "No pressure - focus on curiosity, good habits, and trying new activities.",
        goalDrivenLabel: 'I am curious about a subject or career',
        goalDrivenDesc: 'We will explore what that looks like and what skills connect to it',
        explorationLabel: 'Help me discover what I like',
        explorationDesc: 'Find interests through fun questions and activities',
        validationTone: 'encouraging',
        showAlternatives: false,
        emphasizeTimeline: false,
        yearsRemaining: 6
      };
    case '7th':
      return {
        choiceHeadline: "Let's build your learning foundation",
        choiceSubtext: isIndia
          ? "Small habits now can make a big difference later. Let's focus on growth."
          : "This is a great year to strengthen fundamentals and explore interests.",
        goalDrivenLabel: "I have a subject I'm excited about",
        goalDrivenDesc: 'We will connect it to projects and activities',
        explorationLabel: 'Help me explore options',
        explorationDesc: 'Try different areas to see what fits',
        validationTone: 'encouraging',
        showAlternatives: false,
        emphasizeTimeline: false,
        yearsRemaining: 5
      };
    case '8th':
      return {
        choiceHeadline: "Let's get ready for high school",
        choiceSubtext: isIndia
          ? "This year is about building strong habits and exploring interests."
          : "You can start shaping your interests and activities now.",
        goalDrivenLabel: 'I want to focus on a few interests',
        goalDrivenDesc: 'We will plan small steps to build depth',
        explorationLabel: 'Help me explore options',
        explorationDesc: 'Discover what you might enjoy in high school',
        validationTone: 'encouraging',
        showAlternatives: false,
        emphasizeTimeline: true,
        yearsRemaining: 4
      };
    case '9th':
      return {
        choiceHeadline: "Let's start your college journey!",
        choiceSubtext: isIndia
          ? "Planning early is especially important for studying abroad. We'll guide you through the process."
          : "No pressure - we're just exploring together. You have plenty of time!",
        goalDrivenLabel: "I have a dream school or major I'm curious about",
        goalDrivenDesc: isIndia
          ? "Let's learn what it takes and start building your profile for US colleges"
          : "Let's learn what it takes to get there",
        explorationLabel: "I want to discover what's out there",
        explorationDesc: 'Find out what colleges and careers might be a great fit for you',
        validationTone: 'encouraging',
        showAlternatives: false,
        emphasizeTimeline: true,
        yearsRemaining: 4
      };

    case '10th':
      return {
        choiceHeadline: isIndia
          ? 'Building your profile for US universities'
          : 'Building your college foundation',
        choiceSubtext: isIndia
          ? "Class 10 is important - and so is starting your US application prep. Let's plan together."
          : "This year is about strengthening your path. Let's see where you stand.",
        goalDrivenLabel: 'I have schools catching my eye',
        goalDrivenDesc: isIndia
          ? 'See where you stand and start planning your tests'
          : 'See where you stand and what to focus on',
        explorationLabel: 'Help me find schools that fit',
        explorationDesc: 'Discover schools that match your strengths and interests',
        validationTone: 'realistic-optimistic',
        showAlternatives: true,
        emphasizeTimeline: true,
        yearsRemaining: 3
      };

    case '11th':
      return {
        choiceHeadline: isIndia
          ? 'Junior year: Your US application strategy'
          : 'Time to build your college strategy',
        choiceSubtext: isIndia
          ? "This is when Indian students finalize tests and targets. Let's create your plan."
          : "Junior year is when things get real. Let's build your strategy.",
        goalDrivenLabel: isIndia
          ? 'I have target US schools - check my chances'
          : 'I have target schools - validate my chances',
        goalDrivenDesc: isIndia
          ? 'Get honest feedback including TOEFL, credentials, and financial requirements'
          : 'Get honest feedback on your competitiveness',
        explorationLabel: 'Help me find schools that fit my profile',
        explorationDesc: "Match your strengths to schools where you'll thrive",
        validationTone: 'strategic',
        showAlternatives: true,
        emphasizeTimeline: false,
        yearsRemaining: 2
      };

    default:
      return {
        choiceHeadline: "Let's finalize your college list",
        choiceSubtext: "Senior year is here. Let's make sure your list is strategic.",
        goalDrivenLabel: 'Review my target schools',
        goalDrivenDesc: 'Validate your list has the right balance',
        explorationLabel: 'Help me find last-minute additions',
        explorationDesc: 'Find schools you might have overlooked',
        validationTone: 'strategic',
        showAlternatives: true,
        emphasizeTimeline: false,
        yearsRemaining: 1
      };
  }
}

/**
 * Get validation message based on classification, grade, and gaps
 */
export function getValidationMessage(
  classification: 'reach' | 'match' | 'safety',
  grade: string,
  school: School,
  country: 'US' | 'India',
  gaps?: GapAnalysis
): GradeAwareMessage {
  const yearsRemaining = grade === '6th' ? 7
    : grade === '7th' ? 6
    : grade === '8th' ? 5
    : grade === '9th' ? 4
    : grade === '10th' ? 3
    : grade === '11th' ? 2
    : 1;
  const isIndia = country === 'India';
  const schoolName = school.name || 'this school';

  // Grades 6-9: Always encouraging, focus on the journey
  if (grade === '6th' || grade === '7th' || grade === '8th' || grade === '9th') {
    return {
      headline: `${schoolName} is a great aspiration!`,
      subtext: `You have ${yearsRemaining} years to build toward this goal. ${
        isIndia
          ? 'Starting early gives you time to prepare for SAT, TOEFL, and build a strong profile.'
          : 'Starting early is the best thing you can do.'
      }`,
      tone: 'encouraging',
      showAlternatives: false,
      emphasizeTimeline: true
    };
  }

  // 10th Grade: Honest but optimistic
  if (grade === '10th') {
    const gpaGap = gaps?.academic?.gpaGap || 0;
    const canCloseGap = gpaGap <= 0.5;

    if (canCloseGap || classification === 'match' || classification === 'safety') {
      return {
        headline: `${schoolName} is within reach with focused effort`,
        subtext: isIndia
          ? `Here's what ${schoolName} expects, including from international students. You have time to build your profile.`
          : `Here's what ${schoolName} students typically have. You have ${yearsRemaining} years to close any gaps.`,
        tone: 'realistic-optimistic',
        showAlternatives: false,
        emphasizeTimeline: true
      };
    }

    return {
      headline: `${schoolName} is ambitious - let's explore the path`,
      subtext: isIndia
        ? `${schoolName} is competitive, especially for international students. Here's what you'd need, plus some similar schools to consider.`
        : `${schoolName} is highly competitive. Here's what you'd need, and some similar schools to explore.`,
      tone: 'realistic-optimistic',
      showAlternatives: true,
      emphasizeTimeline: true
    };
  }

  // 11th Grade: Strategic and direct
  const classificationLabels = {
    reach: 'REACH',
    match: 'MATCH',
    safety: 'SAFETY'
  };

  const classificationMessages = {
    reach: {
      headline: `${schoolName} is a ${classificationLabels.reach}`,
      subtext: isIndia
        ? 'Based on your profile and international student requirements, this is competitive. Here is your strategy.'
        : 'Based on your current profile, you will need to exceed expectations. Here is what to focus on.'
    },
    match: {
      headline: `${schoolName} is a ${classificationLabels.match}`,
      subtext: isIndia
        ? `Your profile aligns well with ${schoolName}'s expectations for international students. Stay on track!`
        : `Your profile aligns well with what ${schoolName} looks for. Keep building your application.`
    },
    safety: {
      headline: `${schoolName} is a ${classificationLabels.safety}`,
      subtext: isIndia
        ? `You're well-positioned for ${schoolName}. Consider adding more competitive schools to your list.`
        : `You're well-positioned for ${schoolName}. Make sure to also apply to schools that will challenge you.`
    }
  };

  return {
    ...classificationMessages[classification],
    tone: 'strategic',
    showAlternatives: classification === 'reach',
    emphasizeTimeline: false
  };
}

/**
 * Get encouraging messages for exploration path
 */
export function getExplorationMessages(grade: string, country: 'US' | 'India') {
  const isIndia = country === 'India';

  return {
    interests: {
      title: 'What subjects light you up?',
      subtitle: 'Pick up to 5 that excite you most',
      tip: grade === '9th'
        ? "Don't worry about being sure - you're exploring!"
        : 'Think about classes where time flies by'
    },
    campusVibe: {
      title: 'What kind of campus sounds exciting?',
      subtitle: 'Where would you thrive?',
      tip: isIndia
        ? 'US campuses range from big city to rural - each has unique advantages'
        : "There's no wrong answer - it's about what fits you"
    },
    activities: {
      title: 'What do you enjoy outside of class?',
      subtitle: 'Pick all that apply',
      tip: 'Colleges love depth over breadth - pick things you genuinely enjoy'
    },
    careers: {
      title: "Any careers you're curious about?",
      subtitle: 'No pressure - just exploring',
      tip: grade === '9th'
        ? "Most people change their minds multiple times - that's normal!"
        : 'These help us suggest relevant majors and schools'
    },
    studyAbroad: {
      title: 'Why are you interested in studying in the US?',
      subtitle: 'Pick all that apply',
      tip: 'Understanding your goals helps us find the right schools for you'
    }
  };
}

/**
 * Get action-oriented messages based on classification
 */
export function getActionMessage(
  classification: 'reach' | 'match' | 'safety',
  grade: string,
  country: 'US' | 'India'
): string {
  const isIndia = country === 'India';

  if (grade === '9th') {
    return 'Focus on building great habits now. Your future self will thank you!';
  }

  if (grade === '10th') {
    if (isIndia) {
      return 'This year, focus on strong academics and start TOEFL prep. The foundation you build now matters.';
    }
    return "This year, take on challenging courses and deepen your activities. You're building your story.";
  }

  // 11th grade
  switch (classification) {
    case 'reach':
      if (isIndia) {
        return 'For reach schools, you need to exceed expectations everywhere - academics, tests, activities, and essays.';
      }
      return 'For reach schools, everything needs to be strong. Focus on what you can still improve.';

    case 'match':
      if (isIndia) {
        return "You're on track! Focus on nailing your TOEFL, writing authentic essays, and meeting all deadlines.";
      }
      return "You're on track! Focus on writing compelling essays that tell your unique story.";

    case 'safety':
      if (isIndia) {
        return 'Great position! Make sure this school excites you, and consider adding more competitive options.';
      }
      return "You're in great shape here. Make sure you're also challenging yourself with reach schools.";
  }
}

/**
 * Get time-based urgency message
 */
export function getUrgencyMessage(grade: string, month: number): string | null {
  // month is 0-indexed (0 = January)

  if (grade === '11th') {
    if (month >= 8 && month <= 10) { // Sept-Nov
      return '🚨 Application season is here! Early deadlines are coming up.';
    }
    if (month >= 3 && month <= 5) { // April-June
      return '📝 Summer is coming - great time for SAT prep and essay drafting.';
    }
  }

  if (grade === '10th') {
    if (month === 9) { // October
      return '📊 PSAT month! Even if it does not count, it is great practice.';
    }
  }

  return null;
}
