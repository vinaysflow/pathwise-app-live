import React, { useState } from 'react';
import { MicroAssessmentService, MicroAssessmentResult } from '../../services/assessments/MicroAssessmentService';
import Grade9Assessment from './Grade9Assessment';

interface Grade10AssessmentProps {
  studentProfile: any;
  country?: 'US' | 'India';
  onComplete: (result: MicroAssessmentResult) => void;
  onCancel?: () => void;
}

const Grade10Assessment: React.FC<Grade10AssessmentProps> = ({
  studentProfile,
  country,
  onComplete,
  onCancel
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [noGpaYet, setNoGpaYet] = useState(
    studentProfile.gpa_range?.min === null && studentProfile.gpa_range?.max === null
  );
  const [formData, setFormData] = useState({
    gpa: studentProfile.gpa
      || (studentProfile.gpa_range?.min != null
          ? (studentProfile.gpa_range.min + studentProfile.gpa_range.max) / 2
          : ''),
    apCourses: studentProfile.apCourses || [],
    activities: studentProfile.extracurriculars || [],
    leadershipRoles: studentProfile.leadershipRoles || [],
    interests: studentProfile.interests || [],
    testType: studentProfile.testType || '',
    currentTestScore: studentProfile.satScore || studentProfile.actScore || '',
    targetTestScore: '',
    testDate: '',
    financialAidAwareness: studentProfile.financialAidAwareness || false,
    budget: studentProfile.budget || '',
    collegeResearch: studentProfile.collegeResearch || false
  });
  const [loading, setLoading] = useState(false);

  const totalSteps = 5;

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      const assessmentResult = MicroAssessmentService.assessGrade10({
        ...studentProfile,
        ...formData
      }, country);
      onComplete(assessmentResult);
    } catch (error) {
      console.error('Assessment error:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return noGpaYet || formData.gpa !== '';
      case 2:
        return formData.testType !== '' && formData.targetTestScore !== '';
      case 3:
        return formData.activities.length > 0;
      case 4:
        return formData.interests.length > 0;
      case 5:
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="fade-in max-w-4xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold text-white">Grade 10 Assessment</h2>
          <span className="text-white/70 text-sm">
            Step {currentStep} of {totalSteps}
          </span>
        </div>
        <div className="w-full bg-white/10 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Step Content */}
      <div className="glass rounded-xl p-6 md:p-8 border border-white/10">
        {/* Step 1: Academic Readiness */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>📚</span>
                <span>Academic Readiness</span>
              </h3>
              <p className="text-white/70 text-sm mb-4">
                Assess your GPA trajectory and AP/IB course planning for 11th grade.
              </p>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Current GPA {!noGpaYet && <span className="text-red-400">*</span>}
              </label>
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={formData.gpa}
                onChange={(e) => updateFormData('gpa', parseFloat(e.target.value) || '')}
                disabled={noGpaYet}
                className={`w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 ${noGpaYet ? 'opacity-50 cursor-not-allowed' : ''}`}
                placeholder="e.g., 3.7"
              />
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noGpaYet}
                  onChange={(e) => {
                    setNoGpaYet(e.target.checked);
                    if (e.target.checked) updateFormData('gpa', '');
                  }}
                  className="w-4 h-4 rounded border-white/30 bg-white/10 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-white/70 text-sm">I don't have a GPA yet</span>
              </label>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                AP/IB Courses (Select all that apply)
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {['AP Biology', 'AP Chemistry', 'AP Physics', 'AP Calculus', 'AP English', 'AP History', 'AP Computer Science', 'IB Program'].map(course => (
                  <button
                    key={course}
                    type="button"
                    onClick={() => {
                      const courses = formData.apCourses || [];
                      const updated = courses.includes(course)
                        ? courses.filter(c => c !== course)
                        : [...courses, course];
                      updateFormData('apCourses', updated);
                    }}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      (formData.apCourses || []).includes(course)
                        ? 'bg-blue-500/30 border-blue-400 text-white'
                        : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {course}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Test Prep Planning */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>🧪</span>
                <span>Test Prep Planning</span>
              </h3>
              <p className="text-white/70 text-sm mb-4">
                Plan your SAT/ACT timeline for 11th grade.
              </p>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Test Type <span className="text-red-400">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['SAT', 'ACT', 'Both'].map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateFormData('testType', type)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      formData.testType === type
                        ? 'bg-blue-500/30 border-blue-400 text-white'
                        : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Current Test Score (if any)
              </label>
              <input
                type="number"
                value={formData.currentTestScore}
                onChange={(e) => updateFormData('currentTestScore', e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={formData.testType === 'SAT' ? '400-1600' : '1-36'}
              />
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Target Test Score <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                value={formData.targetTestScore}
                onChange={(e) => updateFormData('targetTestScore', e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={formData.testType === 'SAT' ? 'e.g., 1400' : 'e.g., 30'}
              />
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Planned First Test Date
              </label>
              <input
                type="date"
                value={formData.testDate}
                onChange={(e) => updateFormData('testDate', e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {/* Step 3: Activities */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>🏆</span>
                <span>Extracurricular Activities & Leadership</span>
              </h3>
              <p className="text-white/70 text-sm mb-4">
                Document your activities and leadership roles.
              </p>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Activities <span className="text-red-400">*</span>
              </label>
              <div className="space-y-3">
                {['Sports', 'Music', 'Debate', 'Student Government', 'Volunteering', 'Clubs', 'Internships', 'Research'].map(activity => (
                  <button
                    key={activity}
                    type="button"
                    onClick={() => {
                      const activities = formData.activities || [];
                      const updated = activities.includes(activity)
                        ? activities.filter(a => a !== activity)
                        : [...activities, activity];
                      updateFormData('activities', updated);
                    }}
                    className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                      (formData.activities || []).includes(activity)
                        ? 'bg-green-500/30 border-green-400 text-white'
                        : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {activity}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Leadership Roles
              </label>
              <div className="space-y-3">
                {['President', 'Captain', 'Founder', 'Editor', 'Treasurer', 'Secretary'].map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      const roles = formData.leadershipRoles || [];
                      const updated = roles.includes(role)
                        ? roles.filter(r => r !== role)
                        : [...roles, role];
                      updateFormData('leadershipRoles', updated);
                    }}
                    className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                      (formData.leadershipRoles || []).includes(role)
                        ? 'bg-yellow-500/30 border-yellow-400 text-white'
                        : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Career Exploration */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>🎯</span>
                <span>Career & Major Interests</span>
              </h3>
              <p className="text-white/70 text-sm mb-4">
                Narrow down your interests and research potential majors.
              </p>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Interests <span className="text-red-400">*</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {['Computer Science', 'Business', 'Engineering', 'Medicine', 'Arts', 'Law', 'Education', 'Social Sciences'].map(interest => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => {
                      const interests = formData.interests || [];
                      const updated = interests.includes(interest)
                        ? interests.filter(i => i !== interest)
                        : [...interests, interest];
                      updateFormData('interests', updated);
                    }}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      (formData.interests || []).includes(interest)
                        ? 'bg-indigo-500/30 border-indigo-400 text-white'
                        : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 5: College Readiness */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>🎓</span>
                <span>College Readiness</span>
              </h3>
              <p className="text-white/70 text-sm mb-4">
                Prepare for the college application process.
              </p>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Have you started researching colleges?
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateFormData('collegeResearch', true)}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    formData.collegeResearch
                      ? 'bg-teal-500/30 border-teal-400 text-white'
                      : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => updateFormData('collegeResearch', false)}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    !formData.collegeResearch
                      ? 'bg-teal-500/30 border-teal-400 text-white'
                      : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                  }`}
                >
                  Not yet
                </button>
              </div>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Financial Aid Awareness
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateFormData('financialAidAwareness', true)}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    formData.financialAidAwareness
                      ? 'bg-teal-500/30 border-teal-400 text-white'
                      : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                  }`}
                >
                  Yes, I'm aware
                </button>
                <button
                  type="button"
                  onClick={() => updateFormData('financialAidAwareness', false)}
                  className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                    !formData.financialAidAwareness
                      ? 'bg-teal-500/30 border-teal-400 text-white'
                      : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/15'
                  }`}
                >
                  Not yet
                </button>
              </div>
            </div>

            <div>
              <label className="block text-white/90 mb-2 font-medium">
                Budget (Optional)
              </label>
              <input
                type="number"
                value={formData.budget}
                onChange={(e) => updateFormData('budget', e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 50000"
              />
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between gap-4 mt-8">
          <div>
            {currentStep > 1 && (
              <button
                onClick={handleBack}
                className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
              >
                ← Back
              </button>
            )}
            {onCancel && (
              <button
                onClick={onCancel}
                className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium ml-3"
              >
                Cancel
              </button>
            )}
          </div>
          <button
            onClick={handleNext}
            disabled={!canProceed() || loading}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              !canProceed() || loading
                ? 'bg-white/10 text-white/40 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600'
            }`}
          >
            {loading ? 'Processing...' : currentStep === totalSteps ? 'Complete Assessment' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Grade10Assessment;
