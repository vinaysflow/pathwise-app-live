/**
 * Activity Category Constants
 *
 * Category definitions, descriptions, and mappings for activity classification.
 */

import { ActivityCategory } from '../types';

/**
 * Category metadata
 */
export interface CategoryMetadata {
  category: ActivityCategory;
  displayName: string;
  emoji: string;
  description: string;
  examples: string[];
  keywords: string[]; // For auto-suggestion
}

/**
 * All category metadata
 */
export const CATEGORY_METADATA: Record<ActivityCategory, CategoryMetadata> = {
  [ActivityCategory.SPORTS]: {
    category: ActivityCategory.SPORTS,
    displayName: 'Sports',
    emoji: '⚽',
    description: 'Athletic activities including varsity sports, club sports, and athletic competitions',
    examples: ['Basketball', 'Soccer', 'Track & Field', 'Swimming', 'Tennis'],
    keywords: ['sport', 'athletic', 'team', 'varsity', 'captain', 'coach', 'game', 'match'],
  },
  [ActivityCategory.STUDENT_GOVERNMENT]: {
    category: ActivityCategory.STUDENT_GOVERNMENT,
    displayName: 'Student Government',
    emoji: '🏛️',
    description: 'Student leadership in school governance and representation',
    examples: ['Class President', 'Student Council', 'Class Representative', 'Student Senate'],
    keywords: ['government', 'council', 'president', 'representative', 'senator', 'officer'],
  },
  [ActivityCategory.ACADEMIC_CLUBS]: {
    category: ActivityCategory.ACADEMIC_CLUBS,
    displayName: 'Academic Clubs',
    emoji: '📚',
    description: 'Subject-focused clubs and academic competitions',
    examples: ['Math Club', 'Science Olympiad', 'Quiz Bowl', 'National Honor Society'],
    keywords: ['club', 'academic', 'olympiad', 'competition', 'honor society', 'quiz'],
  },
  [ActivityCategory.RESEARCH]: {
    category: ActivityCategory.RESEARCH,
    displayName: 'Research',
    emoji: '🔬',
    description: 'Independent research projects, lab work, and scientific investigations',
    examples: ['Science Fair', 'Research Internship', 'Lab Assistant', 'Independent Study'],
    keywords: ['research', 'lab', 'science', 'experiment', 'study', 'investigation', 'project'],
  },
  [ActivityCategory.WORK_EXPERIENCE]: {
    category: ActivityCategory.WORK_EXPERIENCE,
    displayName: 'Work Experience',
    emoji: '💼',
    description: 'Part-time jobs, internships, and paid work experience',
    examples: ['Retail Job', 'Internship', 'Tutoring', 'Babysitting', 'Summer Job'],
    keywords: ['work', 'job', 'internship', 'employment', 'paid', 'tutor', 'babysit'],
  },
  [ActivityCategory.COMMUNITY_SERVICE]: {
    category: ActivityCategory.COMMUNITY_SERVICE,
    displayName: 'Community Service',
    emoji: '🤝',
    description: 'Volunteer work and community service activities',
    examples: ['Habitat for Humanity', 'Food Bank', 'Hospital Volunteer', 'Tutoring'],
    keywords: ['volunteer', 'service', 'community', 'charity', 'nonprofit', 'help', 'give back'],
  },
  [ActivityCategory.MUSIC_ARTS]: {
    category: ActivityCategory.MUSIC_ARTS,
    displayName: 'Music/Arts',
    emoji: '🎨',
    description: 'Music, visual arts, performing arts, and creative activities',
    examples: ['Band', 'Orchestra', 'Choir', 'Theater', 'Art Club', 'Dance'],
    keywords: ['music', 'art', 'band', 'orchestra', 'choir', 'theater', 'dance', 'perform', 'paint'],
  },
  [ActivityCategory.ENTREPRENEURSHIP]: {
    category: ActivityCategory.ENTREPRENEURSHIP,
    displayName: 'Entrepreneurship',
    emoji: '🚀',
    description: 'Starting and running businesses, startups, and entrepreneurial ventures',
    examples: ['Startup Founder', 'Business Owner', 'App Development', 'E-commerce'],
    keywords: ['business', 'startup', 'entrepreneur', 'founder', 'company', 'venture', 'app'],
  },
  [ActivityCategory.DEBATE]: {
    category: ActivityCategory.DEBATE,
    displayName: 'Debate',
    emoji: '🎤',
    description: 'Debate team, speech competitions, and public speaking',
    examples: ['Debate Team', 'Model UN', 'Mock Trial', 'Speech & Debate'],
    keywords: ['debate', 'speech', 'model un', 'mock trial', 'public speaking', 'argument'],
  },
  [ActivityCategory.WRITING]: {
    category: ActivityCategory.WRITING,
    displayName: 'Writing',
    emoji: '✍️',
    description: 'Journalism, creative writing, and publishing',
    examples: ['School Newspaper', 'Literary Magazine', 'Blog', 'Publishing'],
    keywords: ['writing', 'journalism', 'newspaper', 'magazine', 'editor', 'author', 'blog'],
  },
  [ActivityCategory.STEM_COMPETITIONS]: {
    category: ActivityCategory.STEM_COMPETITIONS,
    displayName: 'STEM Competitions',
    emoji: '🏆',
    description: 'Science, technology, engineering, and math competitions',
    examples: ['Math Olympiad', 'Science Bowl', 'Coding Competition', 'Engineering Challenge'],
    keywords: ['stem', 'math', 'science', 'engineering', 'coding', 'programming', 'competition'],
  },
  [ActivityCategory.ROBOTICS]: {
    category: ActivityCategory.ROBOTICS,
    displayName: 'Robotics',
    emoji: '🤖',
    description: 'Robotics teams, competitions, and engineering projects',
    examples: ['FIRST Robotics', 'VEX Robotics', 'Robotics Club', 'Engineering Team'],
    keywords: ['robotics', 'robot', 'first', 'vex', 'engineering', 'build', 'compete'],
  },
  [ActivityCategory.FILM_MEDIA]: {
    category: ActivityCategory.FILM_MEDIA,
    displayName: 'Film/Media',
    emoji: '🎬',
    description: 'Film production, photography, and media creation',
    examples: ['Film Club', 'Photography', 'Video Production', 'Yearbook'],
    keywords: ['film', 'video', 'photography', 'media', 'camera', 'production', 'yearbook'],
  },
  [ActivityCategory.BUSINESS]: {
    category: ActivityCategory.BUSINESS,
    displayName: 'Business',
    emoji: '📊',
    description: 'Business clubs, DECA, FBLA, and business-related activities',
    examples: ['DECA', 'FBLA', 'Business Club', 'Economics Club', 'Investment Club'],
    keywords: ['business', 'deca', 'fbla', 'economics', 'finance', 'investment', 'marketing'],
  },
  [ActivityCategory.FAITH_BASED]: {
    category: ActivityCategory.FAITH_BASED,
    displayName: 'Faith-Based Activities',
    emoji: '🙏',
    description: 'Religious groups, mission trips, and faith-based community service',
    examples: ['Youth Group', 'Mission Trip', 'Religious Study', 'Faith-based Service'],
    keywords: ['faith', 'religious', 'church', 'temple', 'mission', 'youth group', 'ministry'],
  },
  [ActivityCategory.OUTDOOR_ACTIVITIES]: {
    category: ActivityCategory.OUTDOOR_ACTIVITIES,
    displayName: 'Outdoor Activities',
    emoji: '🏕️',
    description: 'Hiking, camping, environmental clubs, and outdoor recreation',
    examples: ['Environmental Club', 'Hiking Club', 'Camping', 'Outdoor Education'],
    keywords: ['outdoor', 'hiking', 'camping', 'environment', 'nature', 'conservation', 'ecology'],
  },
  [ActivityCategory.INTERNATIONAL_EXPERIENCE]: {
    category: ActivityCategory.INTERNATIONAL_EXPERIENCE,
    displayName: 'International Experience',
    emoji: '🌍',
    description: 'Study abroad, exchange programs, and international activities',
    examples: ['Study Abroad', 'Exchange Program', 'International Club', 'Language Immersion'],
    keywords: ['international', 'abroad', 'exchange', 'foreign', 'global', 'world', 'travel'],
  },
  [ActivityCategory.HEALTHCARE_ACTIVITIES]: {
    category: ActivityCategory.HEALTHCARE_ACTIVITIES,
    displayName: 'Healthcare Activities',
    emoji: '⚕️',
    description: 'Medical volunteering, healthcare shadowing, and health-related activities',
    examples: ['Hospital Volunteer', 'Medical Shadowing', 'Health Professions Club', 'EMT'],
    keywords: ['medical', 'healthcare', 'hospital', 'doctor', 'nurse', 'health', 'clinical'],
  },
  [ActivityCategory.OTHER]: {
    category: ActivityCategory.OTHER,
    displayName: 'Other',
    emoji: '📋',
    description: 'Other activities that don\'t fit into standard categories',
    examples: ['Unique Club', 'Special Interest', 'Personal Project'],
    keywords: ['other', 'miscellaneous', 'unique', 'special'],
  },
};

/**
 * Get all categories
 */
export function getAllCategories(): ActivityCategory[] {
  return Object.values(ActivityCategory);
}

/**
 * Get category metadata
 */
export function getCategoryMetadata(category: ActivityCategory): CategoryMetadata {
  return CATEGORY_METADATA[category];
}

/**
 * Suggest category based on activity name
 */
export function suggestCategory(activityName: string): ActivityCategory {
  const lowerName = activityName.toLowerCase();

  // Check keywords for each category
  for (const [category, metadata] of Object.entries(CATEGORY_METADATA)) {
    if (metadata.keywords.some((keyword) => lowerName.includes(keyword))) {
      return category as ActivityCategory;
    }
  }

  // Default to OTHER if no match
  return ActivityCategory.OTHER;
}

/**
 * Get categories for a career path (for suggestions)
 */
export function getCategoriesForCareerPath(careerPath: string): ActivityCategory[] {
  const path = careerPath.toLowerCase();

  const careerPathMap: Record<string, ActivityCategory[]> = {
    'pre-med': [
      ActivityCategory.RESEARCH,
      ActivityCategory.HEALTHCARE_ACTIVITIES,
      ActivityCategory.COMMUNITY_SERVICE,
      ActivityCategory.STEM_COMPETITIONS,
    ],
    'engineering': [
      ActivityCategory.ROBOTICS,
      ActivityCategory.STEM_COMPETITIONS,
      ActivityCategory.RESEARCH,
      ActivityCategory.ACADEMIC_CLUBS,
    ],
    'business': [
      ActivityCategory.BUSINESS,
      ActivityCategory.ENTREPRENEURSHIP,
      ActivityCategory.STUDENT_GOVERNMENT,
      ActivityCategory.WORK_EXPERIENCE,
    ],
    'pre-law': [
      ActivityCategory.DEBATE,
      ActivityCategory.STUDENT_GOVERNMENT,
      ActivityCategory.COMMUNITY_SERVICE,
      ActivityCategory.WRITING,
    ],
    'arts': [
      ActivityCategory.MUSIC_ARTS,
      ActivityCategory.FILM_MEDIA,
      ActivityCategory.WRITING,
    ],
    'computer-science': [
      ActivityCategory.ROBOTICS,
      ActivityCategory.STEM_COMPETITIONS,
      ActivityCategory.ENTREPRENEURSHIP,
      ActivityCategory.RESEARCH,
    ],
  };

  return careerPathMap[path] || [];
}
