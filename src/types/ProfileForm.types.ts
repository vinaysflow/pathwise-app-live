/**
 * Profile Form Type Definitions
 *
 * Defines the structure of the profile form data, validation rules,
 * and component props for the 3-step profile setup wizard.
 */

/**
 * Career path options
 */
export type CareerPath =
  | 'pre-med'
  | 'pre-law'
  | 'engineering'
  | 'business'
  | 'liberal-arts'
  | 'undecided';

/**
 * Test type options
 */
export type TestType = 'SAT' | 'ACT' | 'Neither';

/**
 * Campus size categories
 */
export type CampusSize = 'small' | 'medium' | 'large';

/**
 * US Geographic regions
 */
export type Region =
  | 'Northeast'
  | 'Southeast'
  | 'Midwest'
  | 'Southwest'
  | 'West';

/**
 * Grade levels
 */
export type Grade = '9th' | '10th' | '11th' | '12th';

/**
 * Complete profile form data structure
 *
 * This interface represents all data collected across the 3-step wizard:
 * - Step 1: Basic Info (name, grade, year, school, state, career path, major)
 * - Step 2: Academic (GPA, test type, test scores)
 * - Step 3: Preferences (budget, school size, location, first gen)
 */
export interface ProfileFormData {
  // Step 1: Basic Info
  /** Student's full name */
  full_name: string;

  /** Current grade level */
  grade: Grade | '';

  /** Expected graduation year (auto-calculated from grade) */
  graduation_year: number;

  /** High school name */
  high_school: string;

  /** Home state (2-letter code) */
  homeState: string;

  /** Career path category */
  careerPath: CareerPath | '';

  /** Selected major(s) - multiple selection allowed */
  major: string[];

  // Step 2: Academic
  /** GPA on 4.0 scale */
  gpa: number | null;

  /** Test type selection */
  testType: TestType | '';

  /** SAT score (400-1600) - null if not taking SAT */
  satScore: number | null;

  /** ACT score (1-36) - null if not taking ACT */
  actScore: number | null;

  // Step 3: Preferences
  /** Annual budget in dollars ($0-$100,000) */
  budget: number;

  /** Preferred campus size */
  preferredSize: CampusSize | '';

  /** Location preferences (multiple selection) */
  locationPreferences: Region[];

  /** First generation college student */
  firstGeneration: boolean;
}

/**
 * Validation error messages keyed by field name
 */
export interface ValidationErrors {
  [key: string]: string;
}

/**
 * Props for step components
 */
export interface StepProps {
  /** Whether this step is currently visible */
  visible: boolean;

  /** Current form data */
  data: ProfileFormData;

  /** Handler for form field changes */
  onChange: (field: keyof ProfileFormData, value: any) => void;

  /** Handler for advancing to next step (Step 1, Step 2) */
  onNext?: () => void;

  /** Handler for going back to previous step (Step 2, Step 3) */
  onBack?: () => void;

  /** Handler for final form submission (Step 3 only) */
  onSubmit?: () => void;

  /** Validation errors for this step */
  errors: ValidationErrors;

  /** Loading state (for submit button) */
  loading?: boolean;
}

/**
 * Initial form state with empty/default values
 */
export const initialFormData: ProfileFormData = {
  // Step 1
  full_name: '',
  grade: '',
  graduation_year: new Date().getFullYear() + 4,
  high_school: '',
  homeState: '',
  careerPath: '',
  major: [],

  // Step 2
  gpa: null,
  testType: '',
  satScore: null,
  actScore: null,

  // Step 3
  budget: 50000, // Default to $50K
  preferredSize: '',
  locationPreferences: [],
  firstGeneration: false
};
