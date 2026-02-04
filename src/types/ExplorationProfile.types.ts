export interface ExplorationProfile {
  // Academic interests (multi-select, up to 5)
  academicInterests: AcademicInterest[];

  // Campus environment preferences
  campusEnvironment: CampusEnvironment;
  campusSize: CampusSize;

  // Activities they enjoy (multi-select)
  activities: Activity[];

  // Career curiosities (optional, light touch)
  careerCuriosity: string[];

  // Learning style (can be inferred from selections)
  learningStyle: LearningStyle;

  // Geographic preferences (optional)
  regionPreferences?: string[];
  distanceFromHome?: 'close' | 'moderate' | 'anywhere';

  // For Indian students - study abroad motivation
  studyAbroadMotivation?: StudyAbroadMotivation[];

  // Metadata
  completedAt: string;
  lastUpdatedAt?: string;
  version: number;
}

export type AcademicInterest =
  | 'science'
  | 'technology'
  | 'engineering'
  | 'math'
  | 'business'
  | 'art'
  | 'music'
  | 'writing'
  | 'health'
  | 'law'
  | 'social'
  | 'environment'
  | 'education'
  | 'languages'
  | 'history'
  | 'philosophy';

export type CampusEnvironment = 'urban' | 'suburban' | 'rural' | 'any';

export type CampusSize = 'small' | 'medium' | 'large' | 'any';

export type Activity =
  | 'sports'
  | 'music'
  | 'theater'
  | 'robotics'
  | 'debate'
  | 'volunteering'
  | 'gaming'
  | 'coding'
  | 'art'
  | 'writing'
  | 'student_gov'
  | 'research'
  | 'entrepreneurship'
  | 'outdoors'
  | 'journalism'
  | 'photography'
  | 'dance'
  | 'religious'
  | 'cultural';

export type LearningStyle = 'hands-on' | 'theoretical' | 'creative' | 'mixed';

export type StudyAbroadMotivation =
  | 'education_quality'
  | 'career'
  | 'research'
  | 'experience'
  | 'specific_program'
  | 'family'
  | 'immigration'
  | 'networking'
  | 'diversity';

// ============ OPTION DEFINITIONS (for UI) ============

export interface InterestOption {
  value: AcademicInterest;
  label: string;
  emoji: string;
  description: string;
  relatedMajors: string[];
}

export const ACADEMIC_INTEREST_OPTIONS: InterestOption[] = [
  {
    value: 'science',
    label: 'Science & Discovery',
    emoji: '🔬',
    description: 'Biology, Chemistry, Physics, Research',
    relatedMajors: ['Biology', 'Chemistry', 'Physics', 'Biochemistry', 'Neuroscience']
  },
  {
    value: 'technology',
    label: 'Technology',
    emoji: '💻',
    description: 'Coding, AI, Robotics, Cybersecurity',
    relatedMajors: ['Computer Science', 'Information Technology', 'Data Science', 'Cybersecurity']
  },
  {
    value: 'engineering',
    label: 'Engineering',
    emoji: '🔧',
    description: 'Building, designing, problem-solving',
    relatedMajors: ['Mechanical Engineering', 'Electrical Engineering', 'Civil Engineering', 'Chemical Engineering']
  },
  {
    value: 'math',
    label: 'Math & Logic',
    emoji: '📐',
    description: 'Numbers, patterns, problem-solving',
    relatedMajors: ['Mathematics', 'Applied Mathematics', 'Statistics', 'Actuarial Science']
  },
  {
    value: 'business',
    label: 'Business & Leadership',
    emoji: '📊',
    description: 'Entrepreneurship, Finance, Marketing',
    relatedMajors: ['Business Administration', 'Finance', 'Marketing', 'Entrepreneurship', 'Economics']
  },
  {
    value: 'art',
    label: 'Art & Design',
    emoji: '🎨',
    description: 'Visual arts, graphic design, architecture',
    relatedMajors: ['Fine Arts', 'Graphic Design', 'Architecture', 'Art History', 'Industrial Design']
  },
  {
    value: 'music',
    label: 'Music & Performance',
    emoji: '🎵',
    description: 'Instruments, vocals, composition',
    relatedMajors: ['Music', 'Music Performance', 'Music Education', 'Music Production']
  },
  {
    value: 'writing',
    label: 'Writing & Communication',
    emoji: '✍️',
    description: 'Journalism, literature, public speaking',
    relatedMajors: ['English', 'Creative Writing', 'Journalism', 'Communications', 'Public Relations']
  },
  {
    value: 'health',
    label: 'Healthcare',
    emoji: '🏥',
    description: 'Medicine, nursing, public health',
    relatedMajors: ['Pre-Med', 'Nursing', 'Public Health', 'Kinesiology', 'Health Sciences']
  },
  {
    value: 'law',
    label: 'Law & Justice',
    emoji: '⚖️',
    description: 'Legal studies, policy, debate',
    relatedMajors: ['Pre-Law', 'Political Science', 'Criminal Justice', 'Legal Studies']
  },
  {
    value: 'social',
    label: 'Social Sciences',
    emoji: '🌍',
    description: 'Psychology, sociology, understanding people',
    relatedMajors: ['Psychology', 'Sociology', 'Anthropology', 'Social Work']
  },
  {
    value: 'environment',
    label: 'Environment',
    emoji: '🌱',
    description: 'Climate, sustainability, conservation',
    relatedMajors: ['Environmental Science', 'Sustainability', 'Marine Biology', 'Conservation']
  }
];

export interface CampusVibeOption {
  value: { environment: CampusEnvironment; size: CampusSize };
  label: string;
  emoji: string;
  description: string;
}

export const CAMPUS_VIBE_OPTIONS: CampusVibeOption[] = [
  {
    value: { environment: 'urban', size: 'large' },
    label: 'Big City Energy',
    emoji: '🏙️',
    description: 'Urban campus in a major city, endless opportunities, diverse experiences'
  },
  {
    value: { environment: 'suburban', size: 'medium' },
    label: 'College Town Charm',
    emoji: '🎓',
    description: 'Classic campus feel, tight-knit community, strong school spirit'
  },
  {
    value: { environment: 'rural', size: 'medium' },
    label: 'Nature & Academics',
    emoji: '🌲',
    description: 'Beautiful natural setting, peaceful environment, outdoor activities'
  },
  {
    value: { environment: 'any', size: 'small' },
    label: 'Small & Personal',
    emoji: '👥',
    description: 'Know your professors, intimate classes, close relationships'
  },
  {
    value: { environment: 'any', size: 'any' },
    label: "I'm Open to Anything",
    emoji: '✨',
    description: 'Show me all kinds of schools - I want to explore!'
  }
];

export interface ActivityOption {
  value: Activity;
  label: string;
  emoji: string;
}

export const ACTIVITY_OPTIONS: ActivityOption[] = [
  { value: 'sports', label: 'Sports & Fitness', emoji: '⚽' },
  { value: 'music', label: 'Music', emoji: '🎸' },
  { value: 'theater', label: 'Theater & Drama', emoji: '🎭' },
  { value: 'robotics', label: 'Robotics & Tech', emoji: '🤖' },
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
  { value: 'journalism', label: 'Journalism', emoji: '📰' },
  { value: 'photography', label: 'Photography', emoji: '📸' },
  { value: 'dance', label: 'Dance', emoji: '💃' }
];

export interface StudyAbroadMotivationOption {
  value: StudyAbroadMotivation;
  label: string;
  emoji: string;
}

export const STUDY_ABROAD_MOTIVATION_OPTIONS: StudyAbroadMotivationOption[] = [
  { value: 'education_quality', label: 'World-class education', emoji: '🎓' },
  { value: 'career', label: 'Better career opportunities', emoji: '💼' },
  { value: 'research', label: 'Research opportunities', emoji: '🔬' },
  { value: 'experience', label: 'International experience', emoji: '🌎' },
  { value: 'specific_program', label: 'Specific program/major', emoji: '📚' },
  { value: 'family', label: 'Family abroad', emoji: '👨‍👩‍👧' },
  { value: 'networking', label: 'Global network', emoji: '🤝' },
  { value: 'diversity', label: 'Diverse environment', emoji: '🌈' }
];
