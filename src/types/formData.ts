/**
 * Form Data Types
 *
 * These types define the structure of the student profile form data
 * used throughout the PathWise application for college matching.
 */

export type CareerPath = 'pre-med' | 'pre-law' | 'engineering' | 'business' | 'liberal-arts' | 'undecided';

export type GraduateSchool = 'medical-school' | 'law-school' | 'mba' | 'phd' | 'none';

export type TestType = 'SAT' | 'ACT' | 'Both' | '';

export type SchoolSize = 'small' | 'medium' | 'large' | '';

export type FamilyIncome = '0-30k' | '30k-48k' | '48k-75k' | '75k-110k' | '110k+' | 'prefer-not-to-say' | '';

export type ScholarshipPreference = 'academic' | 'athletic' | 'need-based' | 'merit' | 'diversity' | 'community-service';

export type SchoolTypePreference = 'Private' | 'Public' | 'Liberal Arts' | 'Research University';

export type Competitiveness = 'conservative' | 'balanced' | 'aggressive';

export type GPAType = 'unweighted' | 'weighted';

export interface DemonstratedInterest {
  campusVisit?: boolean;
  infoSession?: boolean;
  emailEngagement?: boolean;
  earlySubmission?: boolean;
}

export interface PreferredSchool {
  name: string;
  isCustom?: boolean;
  location?: string;
  acceptanceRate?: string;
}

export interface FormData {
  // Step 1: Basic Info + Major
  name: string;
  homeState: string;
  careerPath: CareerPath | '';
  actualMajor: string[];

  // Step 2: Academic Profile
  gpa: string;
  gpaType: GPAType;
  apCourseCount: number;
  testType: TestType;
  satScore: string;
  actScore: string;
  classRank: string;
  classSize: string;
  schoolType: SchoolTypePreference[];
  competitiveness: Competitiveness;

  // Step 3: Financial & Preferences
  budget: string | number;
  familyIncome: FamilyIncome;
  familySize?: number;
  numInCollege?: number;
  familyAssets?: string;
  firstGeneration: boolean;
  scholarshipPreferences: ScholarshipPreference[];
  demonstratedInterest?: DemonstratedInterest;

  // Step 4: Preferred Schools (BETA)
  preferredSchools: PreferredSchool[];

  // Legacy/Additional Fields
  major: string[];
  intendedGraduateSchool: GraduateSchool | '';
  schoolSize: SchoolSize;
  location: string;
  interests: string[];
  culture: string[];
  extracurriculars: string[];
  ecDepth: string[];
  awards: string[];
}

export interface ProfileFormProps {
  formData: FormData;
  onInputChange: (field: keyof FormData, value: any) => void;
  onCheckboxChange: (field: keyof FormData, value: string) => void;
  profileStep: number;
  onNextStep: () => void;
  onPrevStep: () => void;
  onSubmit: () => void;
  loading?: boolean;
  userRole?: string;
}

export interface ProfileStepProps {
  formData: FormData;
  onInputChange: (field: keyof FormData, value: any) => void;
  onCheckboxChange: (field: keyof FormData, value: string) => void;
}
