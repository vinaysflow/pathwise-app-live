/**
 * Field Relationships Configuration
 *
 * Maps academic majors to related fields for partial matching in program fit calculations.
 * When a student's major is not an exact match, related fields receive partial credit.
 */

import type { ProgramFieldRelationships } from '../types';

/**
 * Comprehensive field relationships for program matching
 *
 * Each major maps to an array of related fields that should receive partial credit
 * in program fit scoring. Exact matches receive full credit (100%), related fields
 * receive partial credit (typically 50%).
 *
 * @example
 * // Student interested in Computer Science
 * FIELD_RELATIONSHIPS['Computer Science']
 * // Returns: ['Computer Science', 'Engineering', 'Mathematics', ...]
 */
export const FIELD_RELATIONSHIPS: ProgramFieldRelationships = {
  // Broad interest mappings (common user selections)
  'tech': [
    'Computer Science',
    'Engineering',
    'Technology',
    'Information Technology',
    'Software Engineering',
    'Data Science',
    'Cybersecurity',
    'Mathematics',
    'Physics',
  ],
  'pre-med': [
    'Medicine',
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Public Health',
    'Pre-Med',
    'Health Sciences',
    'Neuroscience',
  ],
  'premed': [
    'Medicine',
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Public Health',
    'Pre-Med',
    'Health Sciences',
    'Neuroscience',
  ],
  'stem': [
    'Science',
    'Technology',
    'Engineering',
    'Mathematics',
    'Computer Science',
    'Physics',
    'Chemistry',
    'Biology',
  ],
  'business': [
    'Business',
    'Economics',
    'Entrepreneurship',
    'Finance',
    'Marketing',
    'Management',
    'Accounting',
  ],
  'arts': [
    'Fine Arts',
    'Music',
    'Theater',
    'Visual Arts',
    'Design',
    'Performing Arts',
    'Drama',
  ],
  'humanities': [
    'Literature',
    'English',
    'History',
    'Philosophy',
    'Languages',
    'Classics',
  ],
  'social sciences': [
    'Psychology',
    'Sociology',
    'Political Science',
    'Anthropology',
    'Economics',
  ],

  // Specific major mappings
  'Computer Science': [
    'Computer Science',
    'Engineering',
    'Mathematics',
    'Physics',
    'Information Technology',
    'Software Engineering',
    'Data Science',
    'Cybersecurity',
  ],
  'Engineering': [
    'Engineering',
    'Computer Science',
    'Mathematics',
    'Physics',
    'Mechanical Engineering',
    'Electrical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Aerospace Engineering',
  ],
  'Mathematics': [
    'Mathematics',
    'Computer Science',
    'Engineering',
    'Physics',
    'Statistics',
    'Applied Mathematics',
    'Data Science',
  ],
  'Physics': [
    'Physics',
    'Engineering',
    'Mathematics',
    'Computer Science',
    'Astronomy',
    'Chemistry',
  ],
  'Business': [
    'Business',
    'Economics',
    'Entrepreneurship',
    'Finance',
    'Marketing',
    'Management',
    'Accounting',
  ],
  'Economics': [
    'Economics',
    'Business',
    'Mathematics',
    'Statistics',
    'Finance',
  ],
  'Biology': [
    'Biology',
    'Chemistry',
    'Medicine',
    'Public Health',
    'Environmental Science',
    'Biochemistry',
  ],
  'Chemistry': [
    'Chemistry',
    'Biology',
    'Physics',
    'Medicine',
    'Biochemistry',
    'Environmental Science',
  ],
  'Medicine': [
    'Medicine',
    'Biology',
    'Chemistry',
    'Public Health',
    'Biochemistry',
    'Pre-Med',
  ],
  'Pre-Med': [
    'Pre-Med',
    'Medicine',
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Public Health',
    'Health Sciences',
  ],
  'Psychology': [
    'Psychology',
    'Sociology',
    'Social Work',
    'Counseling',
    'Neuroscience',
  ],
  'Sociology': [
    'Sociology',
    'Psychology',
    'Political Science',
    'Anthropology',
    'Social Work',
  ],
  'Political Science': [
    'Political Science',
    'Government',
    'Public Policy',
    'International Relations',
    'Law',
  ],
  'Law': [
    'Law',
    'Political Science',
    'Government',
    'Public Policy',
    'Criminal Justice',
  ],
  'Literature': [
    'Literature',
    'English',
    'Creative Writing',
    'Journalism',
    'Communications',
  ],
  'History': [
    'History',
    'Political Science',
    'Anthropology',
    'Archaeology',
    'Classics',
  ],
  'Music': [
    'Music',
    'Theater',
    'Fine Arts',
    'Performing Arts',
    'Drama',
  ],
  'Theater': [
    'Theater',
    'Drama',
    'Music',
    'Fine Arts',
    'Performing Arts',
  ],
  'Fine Arts': [
    'Fine Arts',
    'Music',
    'Theater',
    'Visual Arts',
    'Design',
  ],
  'Communications': [
    'Communications',
    'Journalism',
    'Media Studies',
    'Public Relations',
    'Marketing',
  ],
} as const;
