/**
 * Major Categories and Career Path Mappings
 *
 * Defines the relationship between career paths and available majors.
 * Used for dynamic major selection in Step 1 of profile setup.
 *
 * Data extracted from alpha version (index.html.backup)
 */

/**
 * Career path options with display information
 */
export const CAREER_PATHS = [
  { name: 'pre-med', label: 'Pre-Med', emoji: '⚕️' },
  { name: 'pre-law', label: 'Pre-Law', emoji: '⚖️' },
  { name: 'engineering', label: 'Engineering', emoji: '🏗️' },
  { name: 'business', label: 'Business', emoji: '💼' },
  { name: 'liberal-arts', label: 'Liberal Arts', emoji: '📚' },
  { name: 'undecided', label: 'Undecided', emoji: '🤔' }
];

/**
 * Major options by career path
 *
 * Maps each career path to an array of relevant majors.
 * Used to populate major selection after career path is chosen.
 */
export const MAJORS_BY_CAREER_PATH = {
  'pre-med': [
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Neuroscience',
    'Psychology',
    'Public Health',
    'Pre-Med'
  ],

  'pre-law': [
    'Political Science',
    'Philosophy',
    'History',
    'English',
    'Economics',
    'Criminal Justice',
    'Pre-Law'
  ],

  'engineering': [
    'Computer Science',
    'Mechanical Engineering',
    'Electrical Engineering',
    'Civil Engineering',
    'Biomedical Engineering',
    'Chemical Engineering',
    'Aerospace Engineering',
    'Software Engineering'
  ],

  'business': [
    'Business Administration',
    'Finance',
    'Marketing',
    'Accounting',
    'Economics',
    'Entrepreneurship',
    'Management',
    'International Business'
  ],

  'liberal-arts': [
    'English',
    'History',
    'Psychology',
    'Sociology',
    'Art',
    'Music',
    'Theater',
    'Philosophy',
    'Anthropology',
    'Communications'
  ],

  'undecided': [
    'Undecided',
    'General Studies',
    'Exploratory'
  ]
};

/**
 * Get majors for a specific career path
 *
 * @param {string} careerPath - The career path key
 * @returns {string[]} Array of major names
 */
export const getMajorsForCareerPath = (careerPath) => {
  return MAJORS_BY_CAREER_PATH[careerPath] || [];
};

/**
 * Related major fields for partial matching in algorithm
 * (From index.html.backup lines 1119-1130)
 */
export const RELATED_MAJOR_FIELDS = {
  'Computer Science': ['Computer Science', 'Engineering', 'Mathematics', 'Physics', 'Information Technology', 'Software Engineering', 'Data Science', 'Cybersecurity'],
  'Engineering': ['Engineering', 'Computer Science', 'Mathematics', 'Physics', 'Mechanical Engineering', 'Electrical Engineering', 'Civil Engineering', 'Chemical Engineering', 'Aerospace Engineering'],
  'Mathematics': ['Mathematics', 'Computer Science', 'Engineering', 'Physics', 'Statistics', 'Applied Mathematics', 'Data Science'],
  'Physics': ['Physics', 'Engineering', 'Mathematics', 'Computer Science', 'Astronomy', 'Chemistry'],
  'Business': ['Business', 'Economics', 'Entrepreneurship', 'Finance', 'Marketing', 'Management', 'Accounting'],
  'Economics': ['Economics', 'Business', 'Mathematics', 'Statistics', 'Finance'],
  'Biology': ['Biology', 'Chemistry', 'Medicine', 'Public Health', 'Environmental Science', 'Biochemistry'],
  'Chemistry': ['Chemistry', 'Biology', 'Physics', 'Medicine', 'Biochemistry', 'Environmental Science'],
  'Medicine': ['Medicine', 'Biology', 'Chemistry', 'Public Health', 'Biochemistry', 'Pre-Med'],
  'Psychology': ['Psychology', 'Sociology', 'Social Work', 'Counseling', 'Neuroscience'],
  'Sociology': ['Sociology', 'Psychology', 'Political Science', 'Anthropology', 'Social Work']
};
