/**
 * Major Mapping Utilities
 *
 * Maps career paths to their corresponding majors for the profile form.
 */

import { CareerPath } from '../types/formData';

export const MAJOR_MAP: Record<CareerPath, string[]> = {
  'pre-med': [
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Neuroscience',
    'Psychology',
    'Public Health'
  ],
  'pre-law': [
    'Political Science',
    'History',
    'English',
    'Philosophy',
    'Economics',
    'Criminal Justice'
  ],
  'engineering': [
    'Computer Science',
    'Mechanical Engineering',
    'Electrical Engineering',
    'Civil Engineering',
    'Biomedical Engineering'
  ],
  'business': [
    'Business Administration',
    'Finance',
    'Marketing',
    'Accounting',
    'Economics',
    'Entrepreneurship'
  ],
  'liberal-arts': [
    'English',
    'History',
    'Psychology',
    'Sociology',
    'Philosophy',
    'Art History'
  ],
  'undecided': [
    'Undecided',
    'Exploratory',
    'General Studies'
  ]
};

/**
 * Get majors for a given career path
 */
export function getMajorsForCareerPath(careerPath: CareerPath | ''): string[] {
  if (!careerPath) return [];
  return MAJOR_MAP[careerPath] || [];
}

/**
 * Get career path from a major
 */
export function getCareerPathFromMajor(major: string): CareerPath {
  for (const [path, majors] of Object.entries(MAJOR_MAP)) {
    if (majors.includes(major)) {
      return path as CareerPath;
    }
  }
  return 'undecided';
}

/**
 * US States constant for the home state selector
 */
export const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' }
];
