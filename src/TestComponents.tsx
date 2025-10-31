import { useState } from 'react'
import { AgeVerificationModal, ConsentModal } from './components/compliance'
import { RoleSelector } from './components/onboarding'
import { AuthModal } from './components/auth'
import { ProfileForm } from './components/profile'
import { FeedbackModal } from './components/feedback'
import { ScholarshipCard } from './components/scholarships'
import { SchoolCard } from './components/schools'
import { ScattergramChart } from './components/visualizations'
import { EssayAnalyzer } from './components/essay'
import { CalendarIntegration } from './components/calendar'
import { DataManagement } from './components/data'
import { ScholarshipMatcher } from './components/scholarship/ScholarshipMatcher.tsx'
import { SchoolSection } from './components/school/SchoolSection'
import { CostComparisonTable } from './components/financial/CostComparisonTable'
import { NotificationProvider, useNotifications } from './components/notifications'
import { StatusBadge } from './components/ui'
import type { FormData } from './types/formData'
import type { StudentProfile } from './components/scholarship/types/Scholarship.types'
import type { School as SchoolMatch } from './components/school/types/School.types'
import type { SchoolCost, FamilyProfile, StudentProfile as FinancialStudentProfile } from './components/financial/types/Financial.types'
import type { FeedbackData } from './components/feedback/FeedbackModal.types'
import type { Scholarship } from './components/scholarships/ScholarshipCard.types'
import type { School } from './components/schools/SchoolCard.types'
import type { Outcome } from './components/visualizations/ScattergramChart.types'

// Inner component that uses the notifications hook
function TestComponentsContent() {
  const notifications = useNotifications()
  const [currentTest, setCurrentTest] = useState<string | null>(null)
  const [ageVerified, setAgeVerified] = useState(false)
  const [consentGiven, setConsentGiven] = useState(false)
  const [role, setRole] = useState<string | null>(null)
  const [profileStep, setProfileStep] = useState(1)
  const [loading, setLoading] = useState(false)

  // Essay Analyzer state
  const [essayText, setEssayText] = useState('')

  // Calendar Integration state
  const [matchedSchools, setMatchedSchools] = useState<School[]>([])

  // SchoolSection state
  const [showMoreSchools, setShowMoreSchools] = useState(false)

  // Feedback Modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false)
  const [feedbackData, setFeedbackData] = useState<FeedbackData>({
    name: '',
    email: '',
    type: 'bug',
    message: '',
    page: 'test-showcase'
  })

  const [formData, setFormData] = useState<FormData>({
    name: '',
    homeState: '',
    careerPath: '',
    actualMajor: [],
    gpa: '3.0',
    gpaType: 'unweighted',
    apCourseCount: 0,
    testType: '',
    satScore: '1000',
    actScore: '18',
    classRank: '',
    classSize: '',
    schoolType: [],
    competitiveness: 'balanced',
    budget: '',
    familyIncome: '',
    familySize: undefined,
    numInCollege: undefined,
    familyAssets: undefined,
    firstGeneration: false,
    scholarshipPreferences: [],
    demonstratedInterest: undefined,
    preferredSchools: [],
    major: [],
    intendedGraduateSchool: '',
    schoolSize: '',
    location: '',
    interests: [],
    culture: [],
    extracurriculars: [],
    ecDepth: [],
    awards: []
  })

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleCheckboxChange = (field: keyof FormData, value: string) => {
    setFormData(prev => {
      const currentValues = (prev[field] as string[]) || []
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value]
      return { ...prev, [field]: newValues }
    })
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    if (type === 'success') {
      notifications.success(message)
    } else {
      notifications.error(message)
    }
  }

  const submitFeedback = async () => {
    setFeedbackSubmitting(true)
    // Simulate API call
    setTimeout(() => {
      setFeedbackSubmitting(false)
      setFeedbackSubmitted(true)
      console.log('Feedback submitted:', feedbackData)
      setTimeout(() => {
        setShowFeedbackModal(false)
        setFeedbackSubmitted(false)
        setFeedbackData({
          name: '',
          email: '',
          type: 'bug',
          message: '',
          page: 'test-showcase'
        })
      }, 2000)
    }, 1000)
  }

  // Mock scholarship data for testing
  const mockScholarship: Scholarship = {
    name: 'STEM Excellence Scholarship',
    amount: 5000,
    renewable: true,
    totalValue: 20000,
    categories: ['STEM', 'Academic Merit', 'Need-Based'],
    missingRequirements: [],
    mayNotQualify: [],
    roi: 500,
    effort: 'medium',
    deadline: '2025-06-30',
    daysUntilDeadline: 120,
    matchScore: 85,
    url: 'https://example.com/scholarship'
  }

  // Mock school data for testing
  const mockSchool: School = {
    name: 'Massachusetts Institute of Technology',
    location: 'Cambridge, MA',
    stateCode: 'MA',
    type: 'Private',
    classification: {
      label: 'Reach',
      icon: '🚀',
      color: 'from-purple-500 to-pink-600'
    },
    admissionProbability: 15,
    acceptanceRate: 4,
    gpa25: 3.9,
    gpa75: 4.0,
    sat25: 1520,
    sat75: 1580,
    tuitionInState: 55000,
    tuitionOutState: 55000,
    prediction: {
      isDataDriven: true,
      insight: 'Strong match for CS program'
    },
    smartExplanation: 'MIT is a top choice for Computer Science with world-class faculty and research opportunities.',
    personalizedReasons: [
      'Top-ranked CS program',
      'Strong research opportunities',
      'Great location in Boston'
    ],
    nextSteps: [
      { type: 'link', text: 'Visit MIT website', url: 'https://mit.edu' },
      { text: 'Prepare application essays' }
    ]
  }

  // Mock outcomes data for scattergram
  const mockOutcomes: Outcome[] = [
    // Accepted students (high stats)
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1580, gpa: 4.0 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1560, gpa: 3.95 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1550, gpa: 3.98 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1540, gpa: 3.92 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1530, gpa: 3.97 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1520, gpa: 3.90 },
    { school: 'Massachusetts Institute of Technology', decision: 'accepted', sat: 1510, gpa: 3.88 },
    // Rejected students (lower stats)
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1420, gpa: 3.75 },
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1400, gpa: 3.70 },
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1380, gpa: 3.65 },
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1350, gpa: 3.60 },
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1480, gpa: 3.78 },
    { school: 'Massachusetts Institute of Technology', decision: 'rejected', sat: 1450, gpa: 3.72 },
    // Waitlisted students (middle stats)
    { school: 'Massachusetts Institute of Technology', decision: 'waitlisted', sat: 1500, gpa: 3.85 },
    { school: 'Massachusetts Institute of Technology', decision: 'waitlisted', sat: 1490, gpa: 3.82 },
    { school: 'Massachusetts Institute of Technology', decision: 'waitlisted', sat: 1510, gpa: 3.83 },
    { school: 'Massachusetts Institute of Technology', decision: 'waitlisted', sat: 1505, gpa: 3.80 },
    { school: 'Massachusetts Institute of Technology', decision: 'waitlisted', sat: 1495, gpa: 3.84 }
  ]

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-6 text-center">🎉 Tonight's Components</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-lg mb-6">
          <h2 className="text-2xl font-semibold mb-4">Test Controls</h2>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setCurrentTest('age')} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">
              1. Age Verification
            </button>
            <button onClick={() => setCurrentTest('consent')} className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold">
              2. Consent Modal
            </button>
            <button onClick={() => setCurrentTest('role')} className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold">
              3. Role Selector
            </button>
            <button onClick={() => setCurrentTest('auth')} className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold">
              4. Auth Modal
            </button>
            <button onClick={() => setCurrentTest('profile')} className="px-6 py-3 bg-pink-600 text-white rounded-lg hover:bg-pink-700 font-semibold">
              5. Profile Form
            </button>
            <button onClick={() => setShowFeedbackModal(true)} className="px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold">
              6. Feedback Modal
            </button>
            <button onClick={() => setCurrentTest('scholarship')} className="px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold">
              7. Scholarship Card
            </button>
            <button onClick={() => setCurrentTest('school')} className="px-6 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-semibold">
              8. School Card
            </button>
            <button onClick={() => setCurrentTest('scattergram')} className="px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold">
              9. Scattergram Chart
            </button>
            <button onClick={() => setCurrentTest('essay')} className="px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-semibold">
              10. Essay Analyzer
            </button>
            <button onClick={() => setCurrentTest('calendar')} className="px-6 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-semibold">
              11. Calendar Integration
            </button>
            <button onClick={() => setCurrentTest('data')} className="px-6 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 font-semibold">
              12. Data Management
            </button>
            <button onClick={() => setCurrentTest('scholarshipMatcher')} className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold">
              13. Scholarship Matcher
            </button>
            <button onClick={() => setCurrentTest('schoolSection')} className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold">
              14. School Section
            </button>
            <button onClick={() => setCurrentTest('costComparison')} className="px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold">
              15. Cost Comparison
            </button>
            <button onClick={() => setCurrentTest('notifications')} className="px-6 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-semibold">
              16. Notification System
            </button>
            <button onClick={() => setCurrentTest('statusBadge')} className="px-6 py-3 bg-pink-600 text-white rounded-lg hover:bg-pink-700 font-semibold">
              17. Status Badge
            </button>
            <button onClick={() => { setCurrentTest(null); setAgeVerified(false); setConsentGiven(false); setRole(null); setProfileStep(1); setShowFeedbackModal(false); setEssayText(''); setMatchedSchools([]); setShowMoreSchools(false); }} className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold">
              🔄 Reset All
            </button>
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded">
            <h3 className="font-semibold mb-2">Status:</h3>
            <p>✅ Age: {ageVerified ? 'Verified' : 'Not verified'}</p>
            <p>✅ Consent: {consentGiven ? 'Given' : 'Not given'}</p>
            <p>✅ Role: {role || 'Not selected'}</p>
            <p className="mt-2 text-sm text-gray-600">📊 507 tests passing! 🎉</p>
          </div>
        </div>

        {currentTest === 'age' && !ageVerified && (
          <AgeVerificationModal 
            onAgeVerified={() => { 
              setAgeVerified(true); 
              setCurrentTest(null);
              alert('Age verified! ✅'); 
            }} 
          />
        )}
        
        {currentTest === 'consent' && (
          <ConsentModal 
            onConsentGiven={() => { 
              setConsentGiven(true); 
              setCurrentTest(null);
              alert('Consent given! ✅'); 
            }} 
          />
        )}
        
        {currentTest === 'role' && (
          <RoleSelector 
            onRoleSelect={(r) => { 
              setRole(r); 
              setCurrentTest(null);
              alert(`Role selected: ${r} ✅`); 
            }} 
          />
        )}
        
        {currentTest === 'auth' && (
          <AuthModal
            show={true}
            onClose={() => setCurrentTest(null)}
            onSignUp={async (email: string, password: string) => {
              console.log('Sign up:', email)
              return { success: true, user: { email, id: '123' } }
            }}
            onSignIn={async (email: string, password: string) => {
              console.log('Sign in:', email)
              return { success: true, user: { email, id: '123' } }
            }}
            onAuthSuccess={(user: any) => {
              alert(`Auth success: ${user.email} ✅`)
              setCurrentTest(null)
            }}
            onContinueAsGuest={() => {
              alert('Guest mode ✅')
              setCurrentTest(null)
            }}
          />
        )}
        
        {currentTest === 'profile' && (
          <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <ProfileForm
              formData={formData}
              onInputChange={handleInputChange}
              onCheckboxChange={handleCheckboxChange}
              profileStep={profileStep}
              onNextStep={() => setProfileStep(prev => Math.min(prev + 1, 4))}
              onPrevStep={() => setProfileStep(prev => Math.max(prev - 1, 1))}
              onSubmit={() => {
                setLoading(true)
                console.log('Profile data:', formData)
                setTimeout(() => {
                  setLoading(false)
                  alert('Profile complete! Check console. ✅')
                  setCurrentTest(null)
                }, 1000)
              }}
              loading={loading}
              userRole="student"
              featureFlags={{ preferredSchools: true }}
            />
          </div>
        )}

        {currentTest === 'scholarship' && (
          <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-md mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Scholarship Card Example</h2>
              <ScholarshipCard scholarship={mockScholarship} />
            </div>
          </div>
        )}

        {currentTest === 'school' && (
          <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">School Card Example</h2>
              <SchoolCard
                school={mockSchool}
                studentData={{
                  homeState: 'NY',
                  gpa: '3.9',
                  satScore: '1450',
                  major: 'Computer Science'
                }}
                getScholarshipsCount={() => 3}
                computePercentiles={() => ({ gpaPercentile: 85, satPercentile: 75, overallPercentile: 80 })}
                onCardClick={(school) => alert(`✅ Card clicked: ${school.name}`)}
                onAddToApplications={(school, insights) => {
                  console.log('Adding school with insights:', school, insights);
                  alert(`✅ Added ${school.name} to applications!`);
                }}
                generateInsights={(school, major) => ({
                  schoolName: school.name,
                  major: major,
                  admissionChance: school.admissionProbability,
                  reasoning: `Great fit for ${major} students`
                })}
              />
            </div>
          </div>
        )}

        {currentTest === 'scattergram' && (
          <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Scattergram Chart Example</h2>
              <p className="text-white/80 mb-4">
                This chart shows how your stats (blue star) compare to historical MIT applicants.
              </p>
              <ScattergramChart
                school={mockSchool}
                userProfile={{ sat: 1450, gpa: 3.8 }}
                outcomes={mockOutcomes}
              />
            </div>
          </div>
        )}

        {currentTest === 'essay' && (
          <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Essay Analyzer Example</h2>
              <p className="text-white/80 mb-4">
                Paste your college essay to get instant feedback on authenticity, insight, and structure.
              </p>
              <EssayAnalyzer
                essayText={essayText}
                onTextChange={setEssayText}
              />
            </div>
          </div>
        )}

        {currentTest === 'calendar' && (
          <div className="bg-gradient-to-br from-amber-900 via-orange-900 to-red-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Calendar Integration Example</h2>
              <p className="text-white/80 mb-4">
                Manage college application deadlines and export them to your calendar.
              </p>

              {/* Sample Schools Selector */}
              <div className="mb-6 space-y-4">
                <div className="bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                  <h3 className="text-lg font-semibold text-white mb-3">Select Sample Schools:</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setMatchedSchools([
                        { name: 'Harvard University' },
                        { name: 'Stanford University' },
                        { name: 'MIT' }
                      ])}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                    >
                      Load 3 Schools
                    </button>
                    <button
                      onClick={() => setMatchedSchools([
                        { name: 'Harvard University' },
                        { name: 'Stanford University' },
                        { name: 'MIT' },
                        { name: 'Yale University' },
                        { name: 'Princeton University' }
                      ])}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                    >
                      Load 5 Schools
                    </button>
                    <button
                      onClick={() => setMatchedSchools([])}
                      className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-white rounded-lg transition-colors"
                    >
                      Clear Schools
                    </button>
                    <button
                      onClick={() => setMatchedSchools([
                        { name: 'Columbia University' },
                        { name: 'University of Pennsylvania' },
                        { name: 'Brown University' },
                        { name: 'Dartmouth College' },
                        { name: 'Cornell University' },
                        { name: 'Duke University' },
                        { name: 'Northwestern University' },
                        { name: 'Johns Hopkins University' }
                      ])}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                    >
                      Load 8 Schools
                    </button>
                  </div>
                  {matchedSchools.length > 0 && (
                    <div className="mt-3 text-white/70 text-sm">
                      Currently loaded: {matchedSchools.map(s => s.name).join(', ')}
                    </div>
                  )}
                </div>
              </div>

              {/* Calendar Integration Component */}
              <CalendarIntegration matchedSchools={matchedSchools} />

              <div className="mt-6 bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                <h3 className="text-lg font-semibold text-white mb-2">📋 How It Works:</h3>
                <ul className="text-white/80 text-sm space-y-2">
                  <li>✅ Automatically generates 4 deadlines per school (Early Decision, Early Action, Regular Decision, FAFSA)</li>
                  <li>✅ Color-coded priority levels (High, Medium, Low)</li>
                  <li>✅ Export to .ics file compatible with Google Calendar, Outlook, and Apple Calendar</li>
                  <li>✅ Sorted chronologically for easy planning</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'data' && (
          <div className="bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Data Management Example</h2>
              <p className="text-white/80 mb-4">
                Export and import your profile data, application results, and progress.
              </p>

              {/* Data Management Component */}
              <DataManagement
                onDataExported={() => {
                  console.log('✅ Data exported successfully');
                }}
                onDataImported={() => {
                  console.log('✅ Data imported successfully');
                  alert('Data imported! Your profile has been restored.');
                }}
              />

              <div className="mt-6 bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                <h3 className="text-lg font-semibold text-white mb-2">📋 How It Works:</h3>
                <ul className="text-white/80 text-sm space-y-2">
                  <li>✅ Export all your data to a JSON backup file</li>
                  <li>✅ Import previously exported data to restore your profile</li>
                  <li>✅ View summary of your current data (profile, outcomes, historical data)</li>
                  <li>✅ Regular backups ensure you never lose your progress</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'scholarshipMatcher' && (
          <div className="bg-gradient-to-br from-green-900 via-emerald-900 to-teal-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-6xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">Scholarship Matcher Example</h2>
              <p className="text-white/80 mb-4">
                Discover personalized scholarship matches based on student profile.
              </p>

              {/* Sample Student Profile Selector */}
              <div className="mb-6 space-y-4">
                <div className="bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                  <h3 className="text-lg font-semibold text-white mb-3">Student Profile:</h3>
                  <div className="grid grid-cols-2 gap-3 text-white/90 text-sm">
                    <div><strong>GPA:</strong> {formData.gpa}</div>
                    <div><strong>Major:</strong> {formData.actualMajor?.join(', ') || 'Not selected'}</div>
                    <div><strong>State:</strong> {formData.homeState || 'Not selected'}</div>
                    <div><strong>Income:</strong> {formData.familyIncome || 'Not provided'}</div>
                  </div>
                  <button
                    onClick={() => setCurrentTest('profile')}
                    className="mt-3 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                  >
                    Edit Profile →
                  </button>
                </div>
              </div>

              {/* Scholarship Matcher Component */}
              <ScholarshipMatcher
                studentProfile={{
                  gpa: formData.gpa || '3.0',
                  actualMajor: formData.actualMajor || [],
                  homeState: formData.homeState || '',
                  familyIncome: formData.familyIncome || '',
                  firstGeneration: formData.firstGeneration || false,
                  demographics: ''
                } as StudentProfile}
                matchedSchools={{
                  reach: [{ name: 'Stanford University' }, { name: 'MIT' }],
                  target: [{ name: 'UC Berkeley' }, { name: 'UCLA' }],
                  safety: [{ name: 'San Jose State University' }]
                }}
                initialDisplayCount={6}
              />

              <div className="mt-6 bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                <h3 className="text-lg font-semibold text-white mb-2">📋 How It Works:</h3>
                <ul className="text-white/80 text-sm space-y-2">
                  <li>✅ Matches scholarships based on GPA, major, demographics, and income</li>
                  <li>✅ Calculates ROI (Return on Investment) per hour of application effort</li>
                  <li>✅ Prioritizes state-specific and school-specific scholarships</li>
                  <li>✅ Shows warnings for missing requirements or qualification concerns</li>
                  <li>✅ Highlights urgent deadlines (less than 30 days away)</li>
                  <li>✅ Displays total potential value including renewable scholarships</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'schoolSection' && (
          <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 p-8 rounded-lg shadow-lg min-h-screen">
            <button
              onClick={() => setCurrentTest(null)}
              className="mb-4 px-4 py-2 bg-white/20 text-white rounded hover:bg-white/30 backdrop-blur-sm"
            >
              ← Back to Menu
            </button>
            <div className="max-w-6xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-4">School Section Example</h2>
              <p className="text-white/80 mb-4">
                View categorized school matches with rich data display, admission probability, and tuition information.
              </p>

              {/* Sample Student Profile */}
              <div className="mb-6 space-y-4">
                <div className="bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                  <h3 className="text-lg font-semibold text-white mb-3">Student Profile:</h3>
                  <div className="grid grid-cols-2 gap-3 text-white/90 text-sm">
                    <div><strong>GPA:</strong> {formData.gpa}</div>
                    <div><strong>SAT:</strong> {formData.satScore}</div>
                    <div><strong>State:</strong> {formData.homeState || 'California'}</div>
                    <div><strong>Major:</strong> {formData.actualMajor?.join(', ') || 'Computer Science'}</div>
                  </div>
                </div>
              </div>

              {/* School Section Component - Great Matches */}
              <SchoolSection
                title="🎯 Great Matches"
                schools={[
                  {
                    name: 'UC Berkeley',
                    location: 'Berkeley, CA',
                    acceptanceRate: 14,
                    admissionProbability: 45,
                    gpa25: 3.7,
                    gpa75: 3.95,
                    sat25: 1350,
                    sat75: 1500,
                    tuitionInState: 14226,
                    tuitionOutState: 43980,
                    stateCode: 'CA',
                    type: 'Public',
                    classification: {
                      label: 'Match',
                      icon: '🎯',
                      color: 'from-green-500 to-emerald-500'
                    },
                    prediction: {
                      isDataDriven: true,
                      insight: 'Strong CS program with good research opportunities'
                    },
                    smartExplanation: 'UC Berkeley is an excellent match based on your academic profile and interest in Computer Science. Your GPA and test scores place you in the middle 50% of admitted students.',
                    personalizedReasons: [
                      'Top-ranked Computer Science program (#1 public university)',
                      'Strong research opportunities and tech industry connections',
                      'In-state tuition provides excellent value',
                      'Located in the heart of Silicon Valley\'s innovation ecosystem'
                    ],
                    nextSteps: [
                      { type: 'text', text: 'Complete UC Application by November 30th' },
                      { type: 'link', text: 'Visit virtual campus tour', url: 'https://visit.berkeley.edu' },
                      { type: 'text', text: 'Research CS department faculty and labs' }
                    ]
                  } as SchoolMatch,
                  {
                    name: 'UCLA',
                    location: 'Los Angeles, CA',
                    acceptanceRate: 11,
                    admissionProbability: 38,
                    gpa25: 3.8,
                    gpa75: 3.98,
                    sat25: 1300,
                    sat75: 1520,
                    tuitionInState: 13401,
                    tuitionOutState: 43003,
                    stateCode: 'CA',
                    type: 'Public',
                    classification: {
                      label: 'Match',
                      icon: '🎯',
                      color: 'from-green-500 to-emerald-500'
                    }
                  } as SchoolMatch,
                  {
                    name: 'UC San Diego',
                    location: 'La Jolla, CA',
                    acceptanceRate: 30,
                    admissionProbability: 60,
                    gpa25: 3.8,
                    gpa75: 4.0,
                    sat25: 1320,
                    sat75: 1500,
                    tuitionInState: 14568,
                    tuitionOutState: 44494,
                    stateCode: 'CA',
                    type: 'Public'
                  } as SchoolMatch,
                  {
                    name: 'UC Davis',
                    location: 'Davis, CA',
                    acceptanceRate: 46,
                    admissionProbability: 70,
                    gpa25: 3.7,
                    gpa75: 4.0,
                    sat25: 1220,
                    sat75: 1460,
                    tuitionInState: 14495,
                    tuitionOutState: 44353,
                    stateCode: 'CA',
                    type: 'Public'
                  } as SchoolMatch
                ]}
                showMore={showMoreSchools}
                setShowMore={setShowMoreSchools}
                addToApplications={(school) => console.log('Added to applications:', school.name)}
                setSelectedSchool={(school) => console.log('Selected school:', school.name)}
                getScholarshipsForSchool={(schoolName) => {
                  // Mock scholarship count
                  if (schoolName === 'UC Berkeley') return 5;
                  if (schoolName === 'UCLA') return 4;
                  if (schoolName === 'UC San Diego') return 3;
                  return 2;
                }}
                formData={{
                  gpa: formData.gpa || '3.8',
                  satScore: formData.satScore || '1400',
                  homeState: formData.homeState || 'CA',
                  major: formData.actualMajor?.[0] || 'Computer Science'
                }}
                generateSmartInsights={(school, major) => ({
                  explanation: `${school.name} is a great fit for your ${major} interests!`,
                  reasons: [
                    'Strong program ranking',
                    'Good value for money',
                    'Excellent career outcomes'
                  ],
                  steps: [
                    { type: 'text', text: 'Complete application' },
                    { type: 'text', text: 'Visit campus' }
                  ]
                })}
                setSmartInsightsData={(data) => console.log('Smart insights:', data)}
                setShowSmartInsights={(show) => console.log('Show insights modal:', show)}
                initialDisplayCount={3}
              />

              <div className="mt-6 bg-white/5 rounded-lg p-4 backdrop-blur-sm">
                <h3 className="text-lg font-semibold text-white mb-2">📋 Features:</h3>
                <ul className="text-white/80 text-sm space-y-2">
                  <li>✅ Classification badges (Reach/Match/Safety)</li>
                  <li>✅ Admission probability with data-driven insights</li>
                  <li>✅ In-state vs out-of-state tuition display</li>
                  <li>✅ Scholarship count badges</li>
                  <li>✅ Student percentile calculations (GPA & SAT)</li>
                  <li>✅ Smart analytics with personalized reasons</li>
                  <li>✅ Actionable next steps</li>
                  <li>✅ "Show More" pagination (3 schools by default)</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'costComparison' && (
          <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-cyan-900 p-8 rounded-lg shadow-2xl min-h-screen">
            <h2 className="text-3xl font-bold mb-6 text-white">💰 Cost Comparison Table</h2>
            <p className="text-lg text-white/80 mb-6">
              Compare the net price and financial aid across schools. This demonstrates EFC calculation, merit aid estimation, and 4-year cost projection.
            </p>

            <CostComparisonTable
              schools={[
                {
                  name: 'Stanford University',
                  tuition: 56169
                },
                {
                  name: 'UC Berkeley',
                  tuition: 43980,
                  tuitionInState: 14226,
                  tuitionOutState: 43980,
                  stateCode: 'CA'
                },
                {
                  name: 'UCLA',
                  tuition: 43003,
                  tuitionInState: 13401,
                  tuitionOutState: 43003,
                  stateCode: 'CA'
                },
                {
                  name: 'MIT',
                  tuition: 55878
                },
                {
                  name: 'San Jose State University',
                  tuition: 17622,
                  tuitionInState: 5742,
                  tuitionOutState: 17622,
                  stateCode: 'CA'
                },
                {
                  name: 'USC',
                  tuition: 61503
                }
              ]}
              studentProfile={{
                gpa: 3.8,
                sat: 1400,
                firstGeneration: false
              }}
              familyProfile={{
                income: 80000,
                size: 4,
                assets: 50000,
                numInCollege: 1
              }}
              highlightTopCount={3}
              annualIncreaseRate={0.03}
            />

            <div className="mt-8 bg-white/10 backdrop-blur-lg p-6 rounded-lg border border-white/20">
              <h3 className="text-xl font-semibold text-white mb-4">📊 Features Demonstrated</h3>
              <ul className="space-y-2 text-white/90">
                <li className="flex items-start">
                  <span className="mr-3">💵</span>
                  <span><strong>EFC Calculation:</strong> Estimates Expected Family Contribution using federal methodology (income protection, asset contribution, household size)</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">🎓</span>
                  <span><strong>Merit Aid:</strong> Calculates academic scholarships based on GPA/SAT (30% for 3.8+/1400+, 20% for 3.5+/1300+, 10% for 3.3+/1200+)</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">💰</span>
                  <span><strong>Need-Based Aid:</strong> Estimates institutional grants covering 70% of demonstrated financial need</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">📈</span>
                  <span><strong>4-Year Projection:</strong> Calculates total cost with 3% annual increase rate</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">✅</span>
                  <span><strong>Best Value Ranking:</strong> Automatically sorts by net price and highlights top 3 most affordable options</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">🏫</span>
                  <span><strong>In-State vs Out-of-State:</strong> Uses appropriate tuition rate based on student's home state (using tuition property as fallback)</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-3">🔢</span>
                  <span><strong>Complete Breakdown:</strong> Shows sticker price, EFC, net price, and 4-year total for comprehensive comparison</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 bg-white/10 backdrop-blur-lg p-6 rounded-lg border border-white/20">
              <h3 className="text-xl font-semibold text-white mb-4">📝 Sample Profile</h3>
              <div className="grid grid-cols-2 gap-4 text-white/90">
                <div>
                  <p><strong>Student:</strong> 3.8 GPA, 1400 SAT</p>
                  <p><strong>Family Income:</strong> $80,000</p>
                  <p><strong>Household Size:</strong> 4 people</p>
                </div>
                <div>
                  <p><strong>Family Assets:</strong> $50,000</p>
                  <p><strong>In College:</strong> 1 student</p>
                  <p><strong>Home State:</strong> California</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'notifications' && (
          <div className="bg-gradient-to-br from-amber-900 via-orange-900 to-yellow-900 p-8 rounded-lg shadow-2xl min-h-screen">
            <h2 className="text-3xl font-bold mb-6 text-white">🔔 Notification System</h2>
            <p className="text-lg text-white/80 mb-8">
              A comprehensive toast notification system with 4 types, queue management, multiple positions, and smooth animations.
            </p>

            <div className="space-y-6">
              {/* Basic Notification Types */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Basic Notification Types</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <button
                    onClick={() => notifications.success('Operation completed successfully!')}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold transition-colors"
                  >
                    Success
                  </button>
                  <button
                    onClick={() => notifications.error('An error occurred. Please try again.')}
                    className="px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold transition-colors"
                  >
                    Error
                  </button>
                  <button
                    onClick={() => notifications.info('Here is some helpful information.')}
                    className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
                  >
                    Info
                  </button>
                  <button
                    onClick={() => notifications.warning('Please review your input carefully.')}
                    className="px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold transition-colors"
                  >
                    Warning
                  </button>
                </div>
              </div>

              {/* Custom Durations */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Custom Durations</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => notifications.success('Quick message!', 2000)}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold transition-colors"
                  >
                    2 seconds
                  </button>
                  <button
                    onClick={() => notifications.info('Standard duration', 5000)}
                    className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
                  >
                    5 seconds (default)
                  </button>
                  <button
                    onClick={() => notifications.warning('Long message...', 10000)}
                    className="px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold transition-colors"
                  >
                    10 seconds
                  </button>
                </div>
              </div>

              {/* Queue Management */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Queue Management</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => {
                      notifications.success('Message 1')
                      setTimeout(() => notifications.info('Message 2'), 100)
                      setTimeout(() => notifications.warning('Message 3'), 200)
                      setTimeout(() => notifications.error('Message 4'), 300)
                    }}
                    className="px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold transition-colors"
                  >
                    Show Multiple
                  </button>
                  <button
                    onClick={() => notifications.clearNotifications()}
                    className="px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-semibold transition-colors"
                  >
                    Clear All
                  </button>
                </div>
                <p className="text-white/70 text-sm mt-3">
                  Active notifications: {notifications.notifications.length} / 5 (max)
                </p>
              </div>

              {/* Position Control */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Different Positions</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => notifications.showNotification('Top Left', { type: 'success', position: 'top-left' })}
                    className="px-4 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold transition-colors"
                  >
                    Top Left
                  </button>
                  <button
                    onClick={() => notifications.showNotification('Top Center', { type: 'info', position: 'top-center' })}
                    className="px-4 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-semibold transition-colors"
                  >
                    Top Center
                  </button>
                  <button
                    onClick={() => notifications.showNotification('Top Right', { type: 'warning', position: 'top-right' })}
                    className="px-4 py-3 bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-semibold transition-colors"
                  >
                    Top Right
                  </button>
                  <button
                    onClick={() => notifications.showNotification('Bottom Left', { type: 'success', position: 'bottom-left' })}
                    className="px-4 py-3 bg-lime-600 text-white rounded-lg hover:bg-lime-700 font-semibold transition-colors"
                  >
                    Bottom Left
                  </button>
                  <button
                    onClick={() => notifications.showNotification('Bottom Center', { type: 'info', position: 'bottom-center' })}
                    className="px-4 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold transition-colors"
                  >
                    Bottom Center
                  </button>
                  <button
                    onClick={() => notifications.showNotification('Bottom Right (default)', { type: 'error', position: 'bottom-right' })}
                    className="px-4 py-3 bg-rose-600 text-white rounded-lg hover:bg-rose-700 font-semibold transition-colors"
                  >
                    Bottom Right
                  </button>
                </div>
              </div>

              {/* Features Summary */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Features</h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-white/80">
                  <li>✓ 4 notification types (success/error/info/warning)</li>
                  <li>✓ 6 position options</li>
                  <li>✓ Queue management with max limit (5)</li>
                  <li>✓ Configurable auto-dismiss duration</li>
                  <li>✓ Slide-in/fade-out animations</li>
                  <li>✓ Manual close button</li>
                  <li>✓ Context API for global access</li>
                  <li>✓ TypeScript with full type safety</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {currentTest === 'statusBadge' && (
          <div className="bg-gradient-to-br from-pink-900 via-rose-900 to-purple-900 p-8 rounded-lg shadow-2xl min-h-screen">
            <h2 className="text-3xl font-bold mb-6 text-white">🏷️ Status Badge Component</h2>
            <p className="text-lg text-white/80 mb-8">
              Reusable badge component with 8 variants, 3 sizes, and optional icons. Perfect for classifications, statuses, and labels.
            </p>

            <div className="space-y-8">
              {/* All Variants */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">All Variants</h3>
                <div className="flex flex-wrap gap-4">
                  <StatusBadge variant="success" label="Success" icon="✓" />
                  <StatusBadge variant="error" label="Error" icon="✕" />
                  <StatusBadge variant="warning" label="Warning" icon="⚠" />
                  <StatusBadge variant="info" label="Info" icon="ℹ" />
                  <StatusBadge variant="reach" label="Reach" icon="🚀" />
                  <StatusBadge variant="match" label="Match" icon="🎯" />
                  <StatusBadge variant="safety" label="Safety" icon="🛡️" />
                  <StatusBadge variant="preferred" label="Preferred" icon="⭐" />
                </div>
              </div>

              {/* Sizes */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Size Options</h3>
                <div className="flex flex-wrap items-center gap-4">
                  <StatusBadge variant="info" label="Small" icon="📏" size="small" />
                  <StatusBadge variant="info" label="Medium" icon="📏" size="medium" />
                  <StatusBadge variant="info" label="Large" icon="📏" size="large" />
                </div>
              </div>

              {/* School Classifications */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">School Classifications</h3>
                <div className="flex flex-wrap gap-4">
                  <StatusBadge variant="reach" label="Reach" icon="🚀" />
                  <StatusBadge variant="match" label="Match" icon="🎯" />
                  <StatusBadge variant="safety" label="Safety" icon="🛡️" />
                </div>
                <p className="text-white/70 text-sm mt-3">
                  Used in SchoolCard to show admission difficulty classification
                </p>
              </div>

              {/* Status Indicators */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Status Indicators</h3>
                <div className="flex flex-wrap gap-4">
                  <StatusBadge variant="success" label="Approved" icon="✓" />
                  <StatusBadge variant="error" label="Rejected" icon="✕" />
                  <StatusBadge variant="warning" label="Pending" icon="⏳" />
                  <StatusBadge variant="info" label="In Review" icon="👁️" />
                </div>
              </div>

              {/* Without Icons */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Text Only (No Icons)</h3>
                <div className="flex flex-wrap gap-4">
                  <StatusBadge variant="success" label="Active" />
                  <StatusBadge variant="error" label="Inactive" />
                  <StatusBadge variant="warning" label="Limited" />
                  <StatusBadge variant="info" label="Beta" />
                </div>
              </div>

              {/* Custom Styling */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">With Custom Classes</h3>
                <div className="flex flex-wrap gap-4">
                  <StatusBadge variant="preferred" label="Featured" icon="⭐" className="ring-2 ring-white/50" />
                  <StatusBadge variant="success" label="New" icon="✨" className="animate-pulse" />
                </div>
              </div>

              {/* Features Summary */}
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-white mb-4">Features</h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-white/80">
                  <li>✓ 8 color variants</li>
                  <li>✓ 3 size options (small/medium/large)</li>
                  <li>✓ Optional icons</li>
                  <li>✓ Gradient backgrounds</li>
                  <li>✓ Hover scale effect</li>
                  <li>✓ Custom className support</li>
                  <li>✓ Accessible with ARIA labels</li>
                  <li>✓ TypeScript type safety</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        <FeedbackModal
          showFeedbackModal={showFeedbackModal}
          setShowFeedbackModal={setShowFeedbackModal}
          feedbackData={feedbackData}
          setFeedbackData={setFeedbackData}
          feedbackSubmitting={feedbackSubmitting}
          setFeedbackSubmitting={setFeedbackSubmitting}
          feedbackSubmitted={feedbackSubmitted}
          setFeedbackSubmitted={setFeedbackSubmitted}
          submitFeedback={submitFeedback}
          currentStep="test-showcase"
          showToast={showToast}
        />
      </div>
    </div>
  )
}

// Export wrapper with NotificationProvider
export default function TestComponents() {
  return (
    <NotificationProvider>
      <TestComponentsContent />
    </NotificationProvider>
  )
}
