import { Scholarship } from '../types';

/**
 * Curated Scholarship Database
 *
 * Current: 50+ high-value scholarships covering all major categories
 *
 * Categories included:
 * - National merit-based (Gates, Coca-Cola, Jack Kent Cooke, etc.)
 * - STEM & Computer Science (Google, Microsoft, Amazon, etc.)
 * - Regional/state scholarships (Cal Grant, Texas, Florida, etc.)
 * - Minority/diversity scholarships (UNCF, Hispanic Heritage, etc.)
 * - Women in STEM (SWE, Girls Who Code, etc.)
 * - Arts & humanities (Scholastic, YoungArts, etc.)
 * - Community service (Prudential Spirit, etc.)
 * - Military/Veterans
 * - First-generation students
 * - Athletic scholarships
 */
export const SCHOLARSHIP_DATABASE: Scholarship[] = [
  {
    id: 'gates-scholarship',
    name: 'Gates Scholarship',
    organization: 'Bill & Melinda Gates Foundation',
    amount: 100000,
    amountType: 'variable',
    deadline: new Date('2025-09-15'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.thegatesscholarship.org',
    description: 'Full-ride scholarship for exceptional minority students from low-income households.',
    eligibility: {
      minGPA: 3.3,
      ethnicities: ['African American', 'Hispanic/Latino', 'Asian American', 'Native American', 'Pacific Islander'],
      financialNeed: true,
      classYear: ['senior']
    },
    requirements: ['Pell Grant eligible', 'Minimum 3.3 GPA', 'US citizen or permanent resident', 'Minority status'],
    applicationProcess: ['Online application', 'Leadership questionnaire', 'Recommendation letters', 'Financial information'],
    tags: ['merit', 'need-based', 'minority', 'full-ride', 'high-value']
  },
  {
    id: 'coca-cola-scholars',
    name: 'Coca-Cola Scholars Program',
    organization: 'Coca-Cola Scholars Foundation',
    amount: 20000,
    amountType: 'fixed',
    deadline: new Date('2025-10-31'),
    isRenewable: false,
    url: 'https://www.coca-colascholarsfoundation.org',
    description: 'Achievement-based scholarship for high school seniors demonstrating leadership.',
    eligibility: {
      minGPA: 3.0,
      classYear: ['senior']
    },
    requirements: ['High school senior', 'Minimum 3.0 GPA', 'US citizen or permanent resident'],
    applicationProcess: ['Online application', 'Essay questions', 'Activities list', 'Transcripts'],
    tags: ['merit', 'leadership', 'national', 'high-value']
  },
  {
    id: 'jack-kent-cooke',
    name: 'Jack Kent Cooke Foundation College Scholarship',
    organization: 'Jack Kent Cooke Foundation',
    amount: 40000,
    amountType: 'variable',
    amountMax: 55000,
    deadline: new Date('2025-11-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.jkcf.org',
    description: 'For high-achieving students with financial need.',
    eligibility: {
      minGPA: 3.5,
      minSAT: 1200,
      financialNeed: true,
      classYear: ['senior']
    },
    requirements: ['Financial need', 'Minimum 3.5 GPA', 'Strong academic record'],
    applicationProcess: ['Online application', 'Essays', 'Transcripts', 'Recommendations', 'Financial documents'],
    tags: ['merit', 'need-based', 'academic', 'high-value']
  },
  {
    id: 'google-generation',
    name: 'Google Generation Scholarship',
    organization: 'Google',
    amount: 10000,
    amountType: 'fixed',
    deadline: new Date('2025-12-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://buildyourfuture.withgoogle.com/scholarships',
    description: 'For students pursuing computer science or related fields.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Computer Science', 'Computer Engineering', 'Software Engineering']
    },
    requirements: ['CS or related major', 'Financial need', 'Leadership', 'Passion for technology'],
    applicationProcess: ['Online application', 'Resume', 'Essays', 'Recommendations'],
    tags: ['stem', 'computer-science', 'merit', 'high-value']
  },
  {
    id: 'swe-scholarship',
    name: 'Society of Women Engineers Scholarship',
    organization: 'Society of Women Engineers',
    amount: 5000,
    amountType: 'range',
    amountMax: 15000,
    deadline: new Date('2025-02-15'),
    isRenewable: true,
    url: 'https://swe.org/scholarships',
    description: 'For women pursuing ABET-accredited engineering programs.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Engineering', 'Computer Science'],
      genders: ['Female']
    },
    requirements: ['Female student', 'Engineering/CS major', 'Minimum 3.0 GPA'],
    applicationProcess: ['Online application', 'Transcripts', 'Two recommendations', 'Essay'],
    tags: ['stem', 'engineering', 'women', 'merit']
  },
  {
    id: 'california-cal-grant',
    name: 'Cal Grant',
    organization: 'California Student Aid Commission',
    amount: 12570,
    amountType: 'variable',
    deadline: new Date('2026-03-02'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.csac.ca.gov',
    description: 'Need-based grant for California residents.',
    eligibility: {
      minGPA: 3.0,
      states: ['CA'],
      financialNeed: true
    },
    requirements: ['California resident', 'Attend California school', 'Submit FAFSA'],
    applicationProcess: ['Submit FAFSA', 'Submit GPA verification', 'Automatic consideration'],
    tags: ['need-based', 'regional', 'california', 'high-value']
  },
  {
    id: 'national-merit',
    name: 'National Merit Scholarship',
    organization: 'National Merit Scholarship Corporation',
    amount: 2500,
    amountType: 'fixed',
    deadline: new Date('2025-10-01'),
    isRenewable: false,
    url: 'https://www.nationalmerit.org',
    description: 'Academic scholarship based on PSAT/NMSQT scores.',
    eligibility: {
      minSAT: 1400,
      classYear: ['junior', 'senior']
    },
    requirements: ['Take PSAT/NMSQT in junior year', 'High test scores', 'US citizen'],
    applicationProcess: ['Take PSAT/NMSQT', 'Application through high school', 'Essay', 'SAT confirmation'],
    tags: ['merit', 'academic', 'test-based']
  },
  {
    id: 'uncf-scholarship',
    name: 'UNCF Scholarships',
    organization: 'United Negro College Fund',
    amount: 5000,
    amountType: 'range',
    amountMax: 25000,
    deadline: new Date('2025-12-15'),
    isRenewable: true,
    url: 'https://www.uncf.org/scholarships',
    description: 'Various scholarships for African American students.',
    eligibility: {
      minGPA: 2.5,
      ethnicities: ['African American', 'Black']
    },
    requirements: ['African American', 'Minimum 2.5 GPA', 'Financial need'],
    applicationProcess: ['UNCF General Application', 'Matched to specific scholarships', 'Essays'],
    tags: ['minority', 'african-american', 'need-based', 'merit']
  },
  {
    id: 'scholastic-art-writing',
    name: 'Scholastic Art & Writing Awards',
    organization: 'Alliance for Young Artists & Writers',
    amount: 10000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2025-12-15'),
    isRenewable: false,
    url: 'https://www.artandwriting.org',
    description: 'For students with exceptional artistic and literary talent.',
    eligibility: {
      classYear: ['freshman', 'sophomore', 'junior', 'senior']
    },
    requirements: ['Submit original artwork or writing', 'Grades 7-12'],
    applicationProcess: ['Submit portfolio', 'Regional and national judging'],
    tags: ['arts', 'writing', 'creative', 'merit', 'high-value']
  },
  {
    id: 'prudential-spirit',
    name: 'Prudential Spirit of Community Awards',
    organization: 'Prudential Financial',
    amount: 5000,
    amountType: 'range',
    amountMax: 5000,
    deadline: new Date('2025-11-01'),
    isRenewable: false,
    url: 'https://spirit.prudential.com',
    description: 'For students demonstrating exemplary community service.',
    eligibility: {
      classYear: ['freshman', 'sophomore', 'junior', 'senior']
    },
    requirements: ['Grades 5-12', 'Volunteer service in past 12 months', 'At least 50 hours'],
    applicationProcess: ['Online application', 'Service project description', 'Recommendation'],
    tags: ['community-service', 'leadership', 'merit']
  },
  // STEM & Computer Science Scholarships
  {
    id: 'microsoft-scholarship',
    name: 'Microsoft Tuition Scholarship',
    organization: 'Microsoft',
    amount: 5000,
    amountType: 'fixed',
    deadline: new Date('2026-02-15'),
    isRenewable: true,
    url: 'https://careers.microsoft.com/students/us/en/usscholarshipprogram',
    description: 'For students pursuing degrees in computer science and related STEM fields.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Computer Science', 'Computer Engineering', 'Software Engineering']
    },
    requirements: ['Enrolled full-time', 'Pursuing CS/related degree', 'Demonstrated passion for technology'],
    applicationProcess: ['Online application', 'Resume', 'Essays', 'Transcript'],
    tags: ['stem', 'computer-science', 'merit', 'tech']
  },
  {
    id: 'amazon-future-engineer',
    name: 'Amazon Future Engineer Scholarship',
    organization: 'Amazon',
    amount: 40000,
    amountType: 'fixed',
    deadline: new Date('2026-01-15'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.amazonfutureengineer.com',
    description: 'Four-year scholarship plus paid summer internship at Amazon for computer science students.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Computer Science', 'Software Engineering', 'Computer Engineering'],
      financialNeed: true
    },
    requirements: ['Financial need', 'CS major', 'US citizen/DACA', 'Paid Amazon internship included'],
    applicationProcess: ['Online application', 'Essays', 'Transcripts', 'Financial info', 'Internship application'],
    tags: ['stem', 'computer-science', 'need-based', 'internship', 'high-value']
  },
  {
    id: 'palantir-scholarship',
    name: 'Palantir Scholarship for Women in Technology',
    organization: 'Palantir Technologies',
    amount: 7000,
    amountType: 'fixed',
    deadline: new Date('2025-12-15'),
    isRenewable: false,
    url: 'https://www.palantir.com/students/scholarship',
    description: 'Scholarship for women studying computer science or related technical fields.',
    eligibility: {
      majors: ['Computer Science', 'Computer Engineering', 'Software Engineering'],
      genders: ['Female']
    },
    requirements: ['Female student', 'CS or related major', 'Technical skills demonstration'],
    applicationProcess: ['Online application', 'Resume', 'Essays', 'Technical questions'],
    tags: ['stem', 'computer-science', 'women', 'tech']
  },
  {
    id: 'girls-who-code',
    name: 'Girls Who Code Scholarship',
    organization: 'Girls Who Code',
    amount: 10000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2026-02-01'),
    isRenewable: false,
    url: 'https://girlswhocode.com/programs/scholarships',
    description: 'For young women pursuing computer science degrees.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Computer Science', 'Information Technology', 'Computer Engineering'],
      genders: ['Female']
    },
    requirements: ['Female student', 'CS major', 'Commitment to closing gender gap in tech'],
    applicationProcess: ['Online application', 'Essays', 'Transcript', 'Recommendations'],
    tags: ['stem', 'computer-science', 'women', 'merit']
  },
  {
    id: 'nsa-stokes',
    name: 'NSA Stokes Educational Scholarship Program',
    organization: 'National Security Agency',
    amount: 30000,
    amountType: 'variable',
    deadline: new Date('2025-10-31'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.nsa.gov/careers',
    description: 'Full scholarship plus summer internships for computer science/cybersecurity students.',
    eligibility: {
      minGPA: 3.0,
      minSAT: 1600,
      majors: ['Computer Science', 'Cybersecurity', 'Computer Engineering']
    },
    requirements: ['US citizen', 'High test scores', 'Service commitment to NSA after graduation'],
    applicationProcess: ['Online application', 'Security clearance', 'Essays', 'Interviews'],
    tags: ['stem', 'computer-science', 'cybersecurity', 'government', 'high-value']
  },
  {
    id: 'ieee-scholarship',
    name: 'IEEE Presidents\' Scholarship',
    organization: 'IEEE',
    amount: 10000,
    amountType: 'fixed',
    deadline: new Date('2025-11-15'),
    isRenewable: false,
    url: 'https://www.ieee.org/scholarships',
    description: 'For students pursuing electrical engineering, electronics, or computer science.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Electrical Engineering', 'Computer Engineering', 'Computer Science']
    },
    requirements: ['Engineering major', 'Academic excellence', 'IEEE student membership'],
    applicationProcess: ['Online application', 'Transcript', 'Essays', 'Recommendations'],
    tags: ['stem', 'engineering', 'computer-science', 'merit']
  },
  {
    id: 'afcea-stem',
    name: 'AFCEA STEM Scholarships',
    organization: 'Armed Forces Communications and Electronics Association',
    amount: 5000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2025-11-01'),
    isRenewable: true,
    url: 'https://www.afcea.org/scholarships',
    description: 'For students pursuing STEM degrees, especially those related to national security.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Computer Science', 'Engineering', 'Cybersecurity', 'Mathematics']
    },
    requirements: ['STEM major', 'US citizen', 'Academic achievement'],
    applicationProcess: ['Online application', 'Transcript', 'Essay', 'Recommendations'],
    tags: ['stem', 'engineering', 'computer-science', 'military', 'merit']
  },
  // Minority & Diversity Scholarships
  {
    id: 'hispanic-heritage',
    name: 'Hispanic Heritage Foundation Scholarship',
    organization: 'Hispanic Heritage Foundation',
    amount: 5000,
    amountType: 'range',
    amountMax: 5000,
    deadline: new Date('2026-02-14'),
    isRenewable: false,
    url: 'https://hispanicheritage.org/programs/scholarships',
    description: 'For Hispanic high school seniors and college students.',
    eligibility: {
      minGPA: 3.0,
      ethnicities: ['Hispanic/Latino']
    },
    requirements: ['Hispanic heritage', 'Minimum 3.0 GPA', 'Leadership and community involvement'],
    applicationProcess: ['Online application', 'Essays', 'Transcript', 'Recommendations'],
    tags: ['minority', 'hispanic-latino', 'merit', 'leadership']
  },
  {
    id: 'thurgood-marshall',
    name: 'Thurgood Marshall College Fund Scholarship',
    organization: 'Thurgood Marshall College Fund',
    amount: 6200,
    amountType: 'range',
    amountMax: 6200,
    deadline: new Date('2025-12-01'),
    isRenewable: true,
    url: 'https://tmcf.org/our-scholarships',
    description: 'For students attending HBCUs and other partner institutions.',
    eligibility: {
      minGPA: 3.0,
      ethnicities: ['African American', 'Black']
    },
    requirements: ['African American student', 'Attending HBCU or partner school', 'Financial need'],
    applicationProcess: ['Online application', 'Essays', 'Transcript', 'FAFSA'],
    tags: ['minority', 'african-american', 'hbcu', 'need-based']
  },
  {
    id: 'apiasf-scholarship',
    name: 'APIASF Scholarship',
    organization: 'Asian & Pacific Islander American Scholarship Fund',
    amount: 5000,
    amountType: 'range',
    amountMax: 20000,
    deadline: new Date('2026-01-15'),
    isRenewable: false,
    url: 'https://www.apiasf.org/scholarship',
    description: 'For Asian American and Pacific Islander students.',
    eligibility: {
      minGPA: 2.7,
      ethnicities: ['Asian American', 'Pacific Islander'],
      financialNeed: true
    },
    requirements: ['Asian/Pacific Islander heritage', 'Financial need', 'US citizen or permanent resident'],
    applicationProcess: ['Online application', 'Essays', 'Transcript', 'FAFSA', 'Recommendations'],
    tags: ['minority', 'asian-american', 'pacific-islander', 'need-based']
  },
  {
    id: 'american-indian-college-fund',
    name: 'American Indian College Fund Scholarship',
    organization: 'American Indian College Fund',
    amount: 5000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2025-05-31'),
    isRenewable: true,
    url: 'https://collegefund.org/students/scholarships',
    description: 'For Native American students pursuing higher education.',
    eligibility: {
      minGPA: 2.0,
      ethnicities: ['Native American', 'Alaska Native']
    },
    requirements: ['Native American/Alaska Native', 'Enrolled tribal member', 'Financial need'],
    applicationProcess: ['Online application', 'Tribal enrollment verification', 'Essays', 'Transcript'],
    tags: ['minority', 'native-american', 'need-based']
  },
  {
    id: 'point-foundation',
    name: 'Point Foundation Scholarship',
    organization: 'Point Foundation',
    amount: 30000,
    amountType: 'variable',
    deadline: new Date('2026-01-28'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://pointfoundation.org/the-point-scholarship',
    description: 'For LGBTQ+ students with leadership potential.',
    eligibility: {
      minGPA: 3.0
    },
    requirements: ['LGBTQ+ student', 'Leadership in LGBTQ+ community', 'Academic merit', 'Financial need'],
    applicationProcess: ['Online application', 'Video submission', 'Essays', 'Recommendations', 'Interview'],
    tags: ['lgbtq', 'leadership', 'merit', 'high-value']
  },
  {
    id: 'davis-putter',
    name: 'Davis-Putter Scholarship Fund',
    organization: 'Davis-Putter Scholarship Fund',
    amount: 15000,
    amountType: 'range',
    amountMax: 15000,
    deadline: new Date('2025-04-01'),
    isRenewable: true,
    url: 'https://davisputter.org',
    description: 'For students active in progressive social change movements.',
    eligibility: {
      financialNeed: true
    },
    requirements: ['Financial need', 'Activism for social justice', 'Economic need', 'Progressive values'],
    applicationProcess: ['Online application', 'Essays on activism', 'Recommendations', 'Financial documentation'],
    tags: ['activism', 'social-justice', 'need-based', 'leadership']
  },
  // Regional/State Scholarships
  {
    id: 'texas-public-educational-grant',
    name: 'Texas Public Educational Grant (TPEG)',
    organization: 'Texas Higher Education Coordinating Board',
    amount: 4000,
    amountType: 'variable',
    deadline: new Date('2026-03-15'),
    isRenewable: true,
    url: 'https://www.texasbestcollegedeals.com',
    description: 'Need-based grant for Texas residents attending Texas public colleges.',
    eligibility: {
      states: ['TX'],
      financialNeed: true
    },
    requirements: ['Texas resident', 'Attending Texas public institution', 'FAFSA submitted', 'Financial need'],
    applicationProcess: ['Submit FAFSA', 'Enroll at Texas public school', 'Automatic consideration'],
    tags: ['need-based', 'regional', 'texas']
  },
  {
    id: 'florida-bright-futures',
    name: 'Florida Bright Futures Scholarship',
    organization: 'Florida Department of Education',
    amount: 6000,
    amountType: 'variable',
    deadline: new Date('2025-08-31'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.floridastudentfinancialaidsg.org/sapbfmain',
    description: 'Merit-based scholarship for Florida residents.',
    eligibility: {
      minGPA: 3.0,
      states: ['FL']
    },
    requirements: ['Florida resident', 'Community service hours', 'Academic achievement', 'Test scores'],
    applicationProcess: ['Complete Florida Financial Aid Application', 'Meet GPA/test requirements', 'Service hours'],
    tags: ['merit', 'regional', 'florida']
  },
  {
    id: 'ny-tap',
    name: 'New York Tuition Assistance Program (TAP)',
    organization: 'New York State Higher Education Services Corporation',
    amount: 5665,
    amountType: 'variable',
    deadline: new Date('2026-06-30'),
    isRenewable: true,
    url: 'https://www.hesc.ny.gov/pay-for-college/financial-aid/types-of-financial-aid/tap',
    description: 'Need-based grant for New York residents.',
    eligibility: {
      states: ['NY'],
      financialNeed: true
    },
    requirements: ['NY resident', 'Attend NY school', 'US citizen/eligible non-citizen', 'Financial need'],
    applicationProcess: ['Submit FAFSA', 'Complete TAP application', 'Automatic consideration'],
    tags: ['need-based', 'regional', 'new-york']
  },
  {
    id: 'washington-college-bound',
    name: 'Washington College Bound Scholarship',
    organization: 'Washington Student Achievement Council',
    amount: 10000,
    amountType: 'variable',
    deadline: new Date('2025-06-30'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.wsac.wa.gov/college-bound',
    description: 'Promise scholarship for low-income Washington students.',
    eligibility: {
      states: ['WA'],
      financialNeed: true
    },
    requirements: ['WA resident', 'Sign pledge in grades 7-8', 'Low income', 'Complete financial aid forms'],
    applicationProcess: ['Sign College Bound pledge', 'Graduate high school', 'Submit FAFSA/WASFA'],
    tags: ['need-based', 'regional', 'washington', 'promise']
  },
  {
    id: 'georgia-hope',
    name: 'Georgia HOPE Scholarship',
    organization: 'Georgia Student Finance Commission',
    amount: 7000,
    amountType: 'variable',
    deadline: new Date('2025-11-15'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.gsfc.org/hope',
    description: 'Merit scholarship for Georgia residents with strong academics.',
    eligibility: {
      minGPA: 3.0,
      states: ['GA']
    },
    requirements: ['Georgia resident', 'Minimum 3.0 GPA', 'Graduate from eligible high school'],
    applicationProcess: ['Complete FAFSA', 'Meet GPA requirements', 'Automatic consideration'],
    tags: ['merit', 'regional', 'georgia']
  },
  // Arts & Humanities
  {
    id: 'youngarts',
    name: 'YoungArts Competition',
    organization: 'National YoungArts Foundation',
    amount: 10000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2025-10-15'),
    isRenewable: false,
    url: 'https://www.youngarts.org',
    description: 'For talented young artists in visual, literary, design and performing arts.',
    eligibility: {
      classYear: ['sophomore', 'junior', 'senior']
    },
    requirements: ['Ages 15-18', 'Submit artistic work', 'US citizen or permanent resident'],
    applicationProcess: ['Submit portfolio/performance', 'Artistic discipline selection', 'Juried review'],
    tags: ['arts', 'creative', 'merit', 'high-value']
  },
  {
    id: 'national-merit-art',
    name: 'National Art Honor Society Scholarship',
    organization: 'National Art Education Association',
    amount: 3000,
    amountType: 'fixed',
    deadline: new Date('2026-02-01'),
    isRenewable: false,
    url: 'https://www.arteducators.org/learn-tools/nahs',
    description: 'For National Art Honor Society members pursuing art education.',
    eligibility: {
      minGPA: 3.0
    },
    requirements: ['NAHS member', 'Pursuing art/art education degree', 'Portfolio submission'],
    applicationProcess: ['Online application', 'Portfolio', 'Essay', 'Recommendations'],
    tags: ['arts', 'merit', 'visual-arts']
  },
  {
    id: 'npr-kroc',
    name: 'NPR/Joan B. Kroc Fellowship',
    organization: 'National Public Radio',
    amount: 45000,
    amountType: 'fixed',
    deadline: new Date('2026-01-15'),
    isRenewable: false,
    url: 'https://www.npr.org/fellowships',
    description: 'Paid fellowship for aspiring journalists and storytellers.',
    eligibility: {
      majors: ['Journalism', 'Communications', 'English']
    },
    requirements: ['Graduating senior or recent grad', 'Interest in journalism', 'Diverse perspectives'],
    applicationProcess: ['Online application', 'Writing samples', 'Audio/video samples', 'Essays'],
    tags: ['journalism', 'communications', 'fellowship', 'high-value']
  },
  {
    id: 'creative-writing-scholarship',
    name: 'Scholastic Creative Writing Scholarship',
    organization: 'Alliance for Young Artists & Writers',
    amount: 10000,
    amountType: 'range',
    amountMax: 10000,
    deadline: new Date('2025-12-15'),
    isRenewable: false,
    url: 'https://www.artandwriting.org',
    description: 'National writing awards for students in grades 7-12.',
    eligibility: {
      classYear: ['freshman', 'sophomore', 'junior', 'senior']
    },
    requirements: ['Grades 7-12', 'Submit original writing', 'US/Canada resident'],
    applicationProcess: ['Submit writing portfolio', 'Regional judging', 'National competition'],
    tags: ['writing', 'creative', 'merit', 'high-value']
  },
  // Additional Merit & Leadership
  {
    id: 'elks-mvs',
    name: 'Elks Most Valuable Student Scholarship',
    organization: 'Elks National Foundation',
    amount: 4000,
    amountType: 'range',
    amountMax: 50000,
    deadline: new Date('2025-11-08'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.elks.org/scholars/scholarships/mvs.cfm',
    description: 'Merit-based scholarship for students demonstrating leadership and financial need.',
    eligibility: {
      minGPA: 3.0,
      classYear: ['senior'],
      financialNeed: true
    },
    requirements: ['High school senior', 'US citizen', 'Leadership', 'Financial need'],
    applicationProcess: ['Online application', 'Transcript', 'SAT/ACT scores', 'Essays', 'Financial info'],
    tags: ['merit', 'leadership', 'need-based', 'high-value']
  },
  {
    id: 'horatio-alger',
    name: 'Horatio Alger Scholarship',
    organization: 'Horatio Alger Association',
    amount: 25000,
    amountType: 'range',
    amountMax: 25000,
    deadline: new Date('2025-10-25'),
    isRenewable: false,
    url: 'https://scholars.horatioalger.org',
    description: 'For students who have overcome significant adversity.',
    eligibility: {
      minGPA: 2.0,
      classYear: ['senior'],
      financialNeed: true
    },
    requirements: ['Overcome adversity', 'Financial need', 'Leadership potential', 'US citizen'],
    applicationProcess: ['Online application', 'Personal narrative', 'Financial documentation', 'Recommendations'],
    tags: ['merit', 'need-based', 'adversity', 'leadership', 'high-value']
  },
  {
    id: 'ronald-mcdonald-house',
    name: 'RMHC/HACER Scholarship',
    organization: 'Ronald McDonald House Charities',
    amount: 100000,
    amountType: 'range',
    amountMax: 100000,
    deadline: new Date('2026-02-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.rmhc.org/scholarships',
    description: 'For Hispanic students with academic achievement and financial need.',
    eligibility: {
      minGPA: 2.7,
      ethnicities: ['Hispanic/Latino'],
      financialNeed: true
    },
    requirements: ['Hispanic heritage', 'Financial need', 'Community involvement', 'Academic merit'],
    applicationProcess: ['Online application', 'Essays', 'Transcript', 'Financial info', 'Recommendations'],
    tags: ['minority', 'hispanic-latino', 'need-based', 'merit', 'high-value']
  },
  {
    id: 'dell-scholars',
    name: 'Dell Scholars Program',
    organization: 'Michael & Susan Dell Foundation',
    amount: 20000,
    amountType: 'fixed',
    deadline: new Date('2026-01-15'),
    isRenewable: false,
    url: 'https://www.dellscholars.org',
    description: 'For students who have overcome obstacles, plus laptop and ongoing support.',
    eligibility: {
      minGPA: 2.4,
      classYear: ['senior'],
      financialNeed: true
    },
    requirements: ['Overcome barriers', 'Financial need', 'College ready', 'Participated in college readiness program'],
    applicationProcess: ['Online application', 'Essays about overcoming obstacles', 'Recommendations', 'FAFSA'],
    tags: ['need-based', 'adversity', 'merit', 'high-value', 'laptop']
  },
  {
    id: 'buick-achievers',
    name: 'Buick Achievers Scholarship',
    organization: 'General Motors',
    amount: 25000,
    amountType: 'range',
    amountMax: 25000,
    deadline: new Date('2026-02-28'),
    isRenewable: true,
    url: 'https://www.buickachievers.com',
    description: 'For students pursuing STEM or business degrees.',
    eligibility: {
      minGPA: 3.0,
      majors: ['Engineering', 'Computer Science', 'Business', 'Technology']
    },
    requirements: ['STEM/business major', 'Financial need', 'Leadership', 'US citizen'],
    applicationProcess: ['Online application', 'Transcript', 'Essays', 'Financial info'],
    tags: ['stem', 'business', 'need-based', 'merit', 'high-value']
  },
  // First-Generation & Low-Income
  {
    id: 'questbridge',
    name: 'QuestBridge National College Match',
    organization: 'QuestBridge',
    amount: 200000,
    amountType: 'variable',
    deadline: new Date('2025-09-26'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.questbridge.org',
    description: 'Full four-year scholarship to top colleges for exceptional low-income students.',
    eligibility: {
      minGPA: 3.5,
      classYear: ['senior'],
      financialNeed: true,
      firstGeneration: true
    },
    requirements: ['Outstanding academics', 'Low income', 'Often first-generation', 'US citizen or DACA'],
    applicationProcess: ['QuestBridge application', 'Partner college ranking', 'Match Day', 'Regular Decision option'],
    tags: ['need-based', 'merit', 'first-generation', 'high-value', 'full-ride']
  },
  {
    id: 'posse-foundation',
    name: 'Posse Foundation Scholarship',
    organization: 'Posse Foundation',
    amount: 160000,
    amountType: 'variable',
    deadline: new Date('2025-08-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.possefoundation.org',
    description: 'Full-tuition leadership scholarship; students attend college as a supportive team.',
    eligibility: {
      classYear: ['senior']
    },
    requirements: ['Leadership potential', 'Academic promise', 'Nominated by high school', 'Specific cities only'],
    applicationProcess: ['High school nomination', 'Large group interview', 'Individual interview', 'Final selection'],
    tags: ['leadership', 'merit', 'full-ride', 'high-value', 'cohort']
  },
  {
    id: 'gold-scholarship',
    name: 'Goldwater Scholarship',
    organization: 'Barry Goldwater Scholarship and Excellence in Education Foundation',
    amount: 7500,
    amountType: 'fixed',
    deadline: new Date('2026-01-31'),
    isRenewable: true,
    url: 'https://goldwaterscholarship.gov',
    description: 'For sophomores and juniors pursuing research careers in STEM.',
    eligibility: {
      minGPA: 3.0,
      classYear: ['sophomore', 'junior'],
      majors: ['Natural Sciences', 'Mathematics', 'Engineering']
    },
    requirements: ['STEM major', 'Research experience', 'Intent for research career', 'US citizen/national'],
    applicationProcess: ['Institutional nomination', 'Research essay', 'Recommendations', 'Transcript'],
    tags: ['stem', 'research', 'merit', 'undergraduate']
  },
  {
    id: 'davidson-fellows',
    name: 'Davidson Fellows Scholarship',
    organization: 'Davidson Institute',
    amount: 50000,
    amountType: 'range',
    amountMax: 50000,
    deadline: new Date('2026-02-15'),
    isRenewable: false,
    url: 'https://www.davidsongifted.org/fellows',
    description: 'For students with extraordinary accomplishments in STEM, music, literature, or philosophy.',
    eligibility: {
      classYear: ['freshman', 'sophomore', 'junior', 'senior']
    },
    requirements: ['Under 18', 'Significant project/accomplishment', 'Exceptional talent'],
    applicationProcess: ['Submit project', 'Detailed application', 'Video', 'Professional recommendations'],
    tags: ['merit', 'stem', 'arts', 'gifted', 'high-value']
  },
  // Athletic Scholarships
  {
    id: 'ncaa-division-i',
    name: 'NCAA Division I Athletic Scholarships',
    organization: 'NCAA Member Institutions',
    amount: 50000,
    amountType: 'variable',
    deadline: new Date('2025-11-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.ncaa.org/sports',
    description: 'Athletic scholarships offered by Division I universities.',
    eligibility: {
      minGPA: 2.3
    },
    requirements: ['Exceptional athletic ability', 'NCAA eligibility', 'Academic standards', 'Recruited by school'],
    applicationProcess: ['Athletic recruitment', 'NCAA Eligibility Center', 'National Letter of Intent'],
    tags: ['athletic', 'sports', 'full-ride', 'high-value']
  },
  {
    id: 'naia-scholarships',
    name: 'NAIA Athletic Scholarships',
    organization: 'NAIA',
    amount: 30000,
    amountType: 'variable',
    deadline: new Date('2025-12-01'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.naia.org',
    description: 'Athletic scholarships at NAIA member schools.',
    eligibility: {
      minGPA: 2.0
    },
    requirements: ['Athletic talent', 'NAIA eligibility', 'Recruited by NAIA school'],
    applicationProcess: ['NAIA Eligibility Center', 'Athletic recruitment', 'School-specific process'],
    tags: ['athletic', 'sports']
  },
  // Military & Veterans
  {
    id: 'rotc-scholarship',
    name: 'Army ROTC Scholarship',
    organization: 'US Army',
    amount: 80000,
    amountType: 'variable',
    deadline: new Date('2026-01-10'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.goarmy.com/careers-and-jobs/find-your-path/army-rotc',
    description: 'Full tuition scholarship with stipend; requires military service commitment.',
    eligibility: {
      minGPA: 2.5
    },
    requirements: ['US citizen', 'Physical fitness', '4-year active duty service commitment', 'Leadership potential'],
    applicationProcess: ['Online application', 'Physical fitness test', 'Interview', 'Board selection'],
    tags: ['military', 'rotc', 'full-ride', 'high-value', 'service']
  },
  {
    id: 'afrotc-scholarship',
    name: 'Air Force ROTC Scholarship',
    organization: 'US Air Force',
    amount: 80000,
    amountType: 'variable',
    deadline: new Date('2026-01-15'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.afrotc.com/scholarships',
    description: 'Full scholarship for students committed to Air Force service.',
    eligibility: {
      minGPA: 3.0,
      minACT: 24
    },
    requirements: ['US citizen', 'Physical standards', 'STEM preferred', '4-year service commitment'],
    applicationProcess: ['Online application', 'Physical fitness assessment', 'Interview', 'Board review'],
    tags: ['military', 'rotc', 'stem-preferred', 'full-ride', 'high-value']
  },
  {
    id: 'nrotc-scholarship',
    name: 'Navy-Marine Corps ROTC Scholarship',
    organization: 'US Navy/Marine Corps',
    amount: 80000,
    amountType: 'variable',
    deadline: new Date('2026-01-31'),
    isRenewable: true,
    renewableYears: 4,
    url: 'https://www.nrotc.navy.mil/scholarships',
    description: 'Full scholarship for future Navy or Marine Corps officers.',
    eligibility: {
      minGPA: 2.5
    },
    requirements: ['US citizen', 'Physical qualification', 'Leadership', '4-5 year service obligation'],
    applicationProcess: ['Online application', 'Physical examination', 'Interview', 'Selection board'],
    tags: ['military', 'rotc', 'navy', 'marines', 'full-ride', 'high-value']
  },
  {
    id: 'pat-tillman',
    name: 'Pat Tillman Foundation Scholarship',
    organization: 'Pat Tillman Foundation',
    amount: 10000,
    amountType: 'fixed',
    deadline: new Date('2026-02-28'),
    isRenewable: false,
    url: 'https://pattillmanfoundation.org',
    description: 'For military veterans and active service members pursuing higher education.',
    eligibility: {},
    requirements: ['Military service member or veteran', 'Leadership', 'Service commitment'],
    applicationProcess: ['Online application', 'Essays', 'Service verification', 'Recommendations'],
    tags: ['military', 'veterans', 'leadership', 'merit', 'high-value']
  },
  // Additional High-Value Scholarships
  {
    id: 'coca-cola-leaders',
    name: 'Coca-Cola Leaders of Promise Scholarship',
    organization: 'Coca-Cola Scholars Foundation',
    amount: 1000,
    amountType: 'fixed',
    deadline: new Date('2026-04-15'),
    isRenewable: false,
    url: 'https://www.coca-colascholarsfoundation.org',
    description: 'For community college students transferring to four-year institutions.',
    eligibility: {
      minGPA: 2.5
    },
    requirements: ['Currently enrolled at community college', 'Planning to transfer', 'Leadership and service'],
    applicationProcess: ['Online application', 'Transcript', 'Leadership activities', 'Essay'],
    tags: ['transfer', 'community-college', 'leadership']
  },
  {
    id: 'regeneron-sts',
    name: 'Regeneron Science Talent Search',
    organization: 'Society for Science',
    amount: 250000,
    amountType: 'range',
    amountMax: 250000,
    deadline: new Date('2025-11-13'),
    isRenewable: false,
    url: 'https://www.societyforscience.org/regeneron-sts',
    description: 'Nation\'s oldest and most prestigious science competition for high school seniors.',
    eligibility: {
      classYear: ['senior'],
      majors: ['Natural Sciences', 'Mathematics', 'Engineering', 'Computer Science']
    },
    requirements: ['High school senior', 'Independent research project', 'STEM focus', 'US citizen/permanent resident'],
    applicationProcess: ['Submit research paper', 'Essays', 'Recommendations', 'Transcript', 'Finalist selection'],
    tags: ['stem', 'research', 'science', 'competition', 'high-value']
  },
  {
    id: 'siemens-competition',
    name: 'Siemens Competition in Math, Science & Technology',
    organization: 'Siemens Foundation',
    amount: 100000,
    amountType: 'range',
    amountMax: 100000,
    deadline: new Date('2025-10-01'),
    isRenewable: false,
    url: 'https://www.siemens-foundation.org',
    description: 'Research competition for high school students in STEM fields.',
    eligibility: {
      classYear: ['junior', 'senior'],
      majors: ['Natural Sciences', 'Mathematics', 'Engineering', 'Technology']
    },
    requirements: ['High school junior or senior', 'Original research project', 'STEM field'],
    applicationProcess: ['Submit research paper', 'Project presentation', 'Regional/national competition'],
    tags: ['stem', 'research', 'science', 'competition', 'high-value']
  },
  {
    id: 'axa-achievement',
    name: 'AXA Achievement Scholarship',
    organization: 'AXA Foundation',
    amount: 25000,
    amountType: 'range',
    amountMax: 25000,
    deadline: new Date('2025-12-15'),
    isRenewable: false,
    url: 'https://www.axa.com/scholarships',
    description: 'For students who demonstrate ambition and drive to succeed in college.',
    eligibility: {
      minGPA: 3.0,
      classYear: ['senior']
    },
    requirements: ['High school senior', 'Academic achievement', 'Goal-oriented', 'US citizen/legal resident'],
    applicationProcess: ['Online application', 'Essays about goals and achievements', 'Recommendations'],
    tags: ['merit', 'achievement', 'leadership', 'high-value']
  }
];

/**
 * Get scholarships by category/tag
 */
export function getScholarshipsByCategory(category: string): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.tags.includes(category));
}

/**
 * Get scholarships by deadline
 */
export function getScholarshipsByDeadline(beforeDate: Date): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.deadline <= beforeDate)
    .sort((a, b) => a.deadline.getTime() - b.deadline.getTime());
}

/**
 * Search scholarships by keyword
 */
export function searchScholarships(query: string): Scholarship[] {
  const lowerQuery = query.toLowerCase();
  return SCHOLARSHIP_DATABASE.filter(s =>
    s.name.toLowerCase().includes(lowerQuery) ||
    s.organization.toLowerCase().includes(lowerQuery) ||
    s.description.toLowerCase().includes(lowerQuery) ||
    s.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
}

/**
 * Get high-value scholarships (>= $10,000)
 */
export function getHighValueScholarships(): Scholarship[] {
  return SCHOLARSHIP_DATABASE.filter(s => s.amount >= 10000)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Database statistics
 */
export const SCHOLARSHIP_DATABASE_STATS = {
  total: SCHOLARSHIP_DATABASE.length,
  totalValue: SCHOLARSHIP_DATABASE.reduce((sum, s) => sum + s.amount, 0),
  averageValue: SCHOLARSHIP_DATABASE.reduce((sum, s) => sum + s.amount, 0) / SCHOLARSHIP_DATABASE.length,
  renewable: SCHOLARSHIP_DATABASE.filter(s => s.isRenewable).length,
  highValue: SCHOLARSHIP_DATABASE.filter(s => s.amount >= 10000).length
};
