import { useState } from 'react'
import { AgeVerificationModal, ConsentModal } from './components/compliance'
import { RoleSelector } from './components/onboarding'
import { AuthModal } from './components/auth'
import { ProfileForm } from './components/profile'
import { FeedbackModal } from './components/feedback'
import { ScholarshipCard } from './components/scholarships'
import type { FormData } from './types/formData'
import type { FeedbackData } from './components/feedback/FeedbackModal.types'
import type { Scholarship } from './components/scholarships/ScholarshipCard.types'

export default function TestComponents() {
  const [currentTest, setCurrentTest] = useState<string | null>(null)
  const [ageVerified, setAgeVerified] = useState(false)
  const [consentGiven, setConsentGiven] = useState(false)
  const [role, setRole] = useState<string | null>(null)
  const [profileStep, setProfileStep] = useState(1)
  const [loading, setLoading] = useState(false)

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
    alert(`${type.toUpperCase()}: ${message}`)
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
            <button onClick={() => { setCurrentTest(null); setAgeVerified(false); setConsentGiven(false); setRole(null); setProfileStep(1); setShowFeedbackModal(false); }} className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold">
              🔄 Reset All
            </button>
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded">
            <h3 className="font-semibold mb-2">Status:</h3>
            <p>✅ Age: {ageVerified ? 'Verified' : 'Not verified'}</p>
            <p>✅ Consent: {consentGiven ? 'Given' : 'Not given'}</p>
            <p>✅ Role: {role || 'Not selected'}</p>
            <p className="mt-2 text-sm text-gray-600">📊 289 tests passing! 🎉</p>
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
