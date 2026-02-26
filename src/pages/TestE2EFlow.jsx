/**
 * End-to-End Flow Test Page
 *
 * Complete flow testing:
 * 1. Student Profile Input
 * 2. School Data
 * 3. Calculate Enhanced Match with V2
 * 4. Display Results with ScoreBreakdown
 * 5. Verify All Calculations
 */

import React, { useState } from 'react';
import { calculateEnhancedMatchWithV2 } from '../services/matching/MatchingService';
import { ScoreBreakdown } from '../components/portfolio/ScoreBreakdown';

const TestE2EFlow = () => {
  const [calculatedResults, setCalculatedResults] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState('student1');
  const [selectedSchool, setSelectedSchool] = useState('school1');
  const [showRawData, setShowRawData] = useState(false);
  const [clickedDimension, setClickedDimension] = useState(null);

  // Test Student Profiles
  const studentProfiles = {
    student1: {
      name: "High Achiever",
      description: "Strong academics, high income family",
      profile: {
        gpa: 3.9,
        satScore: 1480,
        actScore: 33,
        major: 'Computer Science',
        budget: '60000',
        familyIncome: '110k+',
        homeState: 'CA',
        demographics: 'Asian',
        firstGeneration: false,
        preferredSize: 'large',
        careerEarningsGoal: 120000,
      }
    },
    student2: {
      name: "First-Gen Low Income",
      description: "Good grades, needs financial aid",
      profile: {
        gpa: 3.5,
        satScore: 1200,
        actScore: 26,
        major: 'Business',
        budget: '15000',
        familyIncome: '0-30k',
        homeState: 'TX',
        demographics: 'Hispanic',
        firstGeneration: true,
        preferredSize: 'medium',
        careerEarningsGoal: 80000,
      }
    },
    student3: {
      name: "Average Student",
      description: "Middle-of-road student, moderate resources",
      profile: {
        gpa: 3.2,
        satScore: 1150,
        actScore: 24,
        major: 'Psychology',
        budget: '30000',
        familyIncome: '48k-75k',
        homeState: 'NY',
        demographics: 'White',
        firstGeneration: false,
        preferredSize: 'medium',
        careerEarningsGoal: 60000,
      }
    },
    student4: {
      name: "STEM Focus",
      description: "Strong STEM scores, engineering track",
      profile: {
        gpa: 3.7,
        satScore: 1350,
        actScore: 30,
        major: 'Engineering',
        budget: '40000',
        familyIncome: '75k-110k',
        homeState: 'IL',
        demographics: 'Black',
        firstGeneration: false,
        preferredSize: 'large',
        careerEarningsGoal: 95000,
      }
    },
  };

  // Test School Data
  const schools = {
    school1: {
      name: "Elite Tech University",
      description: "Top-tier CS program, expensive, high outcomes",
      data: {
        id: 'elite-tech-1',
        name: 'Elite Tech University',
        state: 'CA',
        acceptance_rate: 5,
        sat_math_25th: 750,
        sat_math_75th: 800,
        sat_ebrw_25th: 720,
        sat_ebrw_75th: 780,
        gpa_25th: 3.9,
        gpa_75th: 4.0,
        tuition_in_state: 45000,
        tuition_out_of_state: 60000,
        programs: { computer: 0.35, engineering: 0.25 },
        retention_rate: 0.98,
        four_year_graduation_rate: 0.92,
        six_year_graduation_rate: 0.97,
        median_earnings_10_yrs: 125000,
        average_net_price_by_income: {
          '0-30000': 15000,
          '30001-48000': 18000,
          '48001-75000': 25000,
          '75001-110000': 35000,
          '110001-plus': 50000,
        },
        three_year_repayment_rate: 0.95,
        demographics: {
          race_ethnicity: {
            asian: 0.35,
            black: 0.05,
            hispanic: 0.12,
            white: 0.40,
          }
        },
        first_generation_share: 0.08,
        undergraduate_size: 8000,
        average_class_size: 18,
        instructional_expenditure_per_fte: 45000,
      }
    },
    school2: {
      name: "State University",
      description: "Affordable, good programs, diverse",
      data: {
        id: 'state-u-2',
        name: 'State University',
        state: 'TX',
        acceptance_rate: 45,
        sat_math_25th: 550,
        sat_math_75th: 670,
        sat_ebrw_25th: 540,
        sat_ebrw_75th: 660,
        gpa_25th: 3.2,
        gpa_75th: 3.8,
        tuition_in_state: 12000,
        tuition_out_of_state: 28000,
        programs: { business: 0.20, psychology: 0.08, computer: 0.12 },
        retention_rate: 0.85,
        four_year_graduation_rate: 0.55,
        six_year_graduation_rate: 0.72,
        median_earnings_10_yrs: 65000,
        average_net_price_by_income: {
          '0-30000': 8000,
          '30001-48000': 10000,
          '48001-75000': 14000,
          '75001-110000': 18000,
          '110001-plus': 22000,
        },
        three_year_repayment_rate: 0.78,
        demographics: {
          race_ethnicity: {
            asian: 0.08,
            black: 0.12,
            hispanic: 0.38,
            white: 0.35,
          }
        },
        first_generation_share: 0.32,
        undergraduate_size: 35000,
        average_class_size: 35,
        instructional_expenditure_per_fte: 18000,
      }
    },
    school3: {
      name: "Liberal Arts College",
      description: "Small, expensive, great outcomes, limited STEM",
      data: {
        id: 'liberal-arts-3',
        name: 'Liberal Arts College',
        state: 'NY',
        acceptance_rate: 22,
        sat_math_25th: 650,
        sat_math_75th: 750,
        sat_ebrw_25th: 680,
        sat_ebrw_75th: 760,
        gpa_25th: 3.6,
        gpa_75th: 3.95,
        tuition_in_state: 55000,
        tuition_out_of_state: 55000,
        programs: { psychology: 0.15, business: 0.08, computer: 0.05 },
        retention_rate: 0.94,
        four_year_graduation_rate: 0.88,
        six_year_graduation_rate: 0.92,
        median_earnings_10_yrs: 75000,
        average_net_price_by_income: {
          '0-30000': 12000,
          '30001-48000': 15000,
          '48001-75000': 22000,
          '75001-110000': 32000,
          '110001-plus': 48000,
        },
        three_year_repayment_rate: 0.89,
        demographics: {
          race_ethnicity: {
            asian: 0.12,
            black: 0.08,
            hispanic: 0.10,
            white: 0.62,
          }
        },
        first_generation_share: 0.15,
        undergraduate_size: 2500,
        average_class_size: 15,
        instructional_expenditure_per_fte: 55000,
      }
    },
  };

  const handleCalculate = () => {
    const student = studentProfiles[selectedStudent].profile;
    const school = schools[selectedSchool].data;

    if (import.meta.env.DEV) console.log('🧪 E2E Test: Calculating match scores...');
    if (import.meta.env.DEV) console.log('Student Profile:', student);
    if (import.meta.env.DEV) console.log('School Data:', school);

    try {
      const results = calculateEnhancedMatchWithV2(student, school);
      if (import.meta.env.DEV) console.log('✅ Calculation successful!');
      if (import.meta.env.DEV) console.log('Results:', results);

      // Validation checks
      const validationResults = validateResults(results);
      if (import.meta.env.DEV) console.log('Validation:', validationResults);

      setCalculatedResults({
        ...results,
        validation: validationResults,
        studentName: studentProfiles[selectedStudent].name,
        schoolName: schools[selectedSchool].name,
      });
    } catch (error) {
      console.error('❌ Calculation failed:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const validateResults = (results) => {
    const checks = {
      hasTraditionalScores: !!(results.totalScore !== undefined),
      hasEnhancedScores: !!(results.enhancedScores),
      traditionalScoreInRange: results.totalScore >= 0 && results.totalScore <= 100,
      enhancedScoreInRange: results.enhancedScores?.totalScore >= 0 && results.enhancedScores?.totalScore <= 60,
      hasLetterGrade: !!(results.enhancedScores?.letterGrade),
      hasBreakdown: !!(results.enhancedScores?.breakdown),
      noNaN: !Object.values(results).some(v => typeof v === 'number' && isNaN(v)),
      noInfinity: !Object.values(results).some(v => v === Infinity || v === -Infinity),
    };

    const allPassed = Object.values(checks).every(v => v === true);

    return {
      checks,
      allPassed,
      summary: allPassed ? '✅ All validations passed' : '❌ Some validations failed',
    };
  };

  const handleDimensionClick = (dimension) => {
    setClickedDimension(dimension);
    if (import.meta.env.DEV) console.log(`📊 User clicked dimension: ${dimension}`);
    setTimeout(() => setClickedDimension(null), 2000);
  };

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-3">
            End-to-End Flow Test
          </h1>
          <p className="text-white/60 text-lg">
            Complete matching system: Student → Calculation → Display
          </p>
        </div>

        {/* Dimension Click Feedback */}
        {clickedDimension && (
          <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce">
            📊 Clicked: {clickedDimension}
          </div>
        )}

        {/* Input Selection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Student Selection */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              1. Select Student Profile
            </h2>
            <div className="space-y-3">
              {Object.entries(studentProfiles).map(([key, student]) => (
                <label
                  key={key}
                  className={`block p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedStudent === key
                      ? 'border-blue-500 bg-blue-500/20'
                      : 'border-white/20 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <input
                    type="radio"
                    name="student"
                    value={key}
                    checked={selectedStudent === key}
                    onChange={(e) => setSelectedStudent(e.target.value)}
                    className="mr-3"
                  />
                  <span className="text-white font-semibold">{student.name}</span>
                  <p className="text-white/60 text-sm ml-6 mt-1">
                    {student.description}
                  </p>
                  {selectedStudent === key && (
                    <div className="ml-6 mt-2 text-xs text-white/70 space-y-1">
                      <div>GPA: {student.profile.gpa} | SAT: {student.profile.satScore}</div>
                      <div>Major: {student.profile.major} | Income: {student.profile.familyIncome}</div>
                      <div>First-Gen: {student.profile.firstGeneration ? 'Yes' : 'No'}</div>
                    </div>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* School Selection */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              2. Select School
            </h2>
            <div className="space-y-3">
              {Object.entries(schools).map(([key, school]) => (
                <label
                  key={key}
                  className={`block p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedSchool === key
                      ? 'border-green-500 bg-green-500/20'
                      : 'border-white/20 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <input
                    type="radio"
                    name="school"
                    value={key}
                    checked={selectedSchool === key}
                    onChange={(e) => setSelectedSchool(e.target.value)}
                    className="mr-3"
                  />
                  <span className="text-white font-semibold">{school.name}</span>
                  <p className="text-white/60 text-sm ml-6 mt-1">
                    {school.description}
                  </p>
                  {selectedSchool === key && (
                    <div className="ml-6 mt-2 text-xs text-white/70 space-y-1">
                      <div>Acceptance: {school.data.acceptance_rate.toFixed(0)}% | State: {school.data.state}</div>
                      <div>Tuition (In-State): ${(school.data.tuition_in_state || 0).toLocaleString()}</div>
                      <div>Median Earnings: ${(school.data.median_earnings_10_yrs || 0).toLocaleString()}</div>
                    </div>
                  )}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Calculate Button */}
        <div className="flex justify-center">
          <button
            onClick={handleCalculate}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-12 py-4 rounded-xl text-xl font-bold shadow-lg transform hover:scale-105 transition-all"
          >
            🧪 Calculate Enhanced Match
          </button>
        </div>

        {/* Results Display */}
        {calculatedResults && (
          <div className="space-y-6">
            {/* Match Summary */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                3. Match Results
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-white/5 rounded-lg p-4">
                  <div className="text-white/60 text-sm mb-1">Student</div>
                  <div className="text-white font-semibold text-lg">
                    {calculatedResults.studentName}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-4">
                  <div className="text-white/60 text-sm mb-1">School</div>
                  <div className="text-white font-semibold text-lg">
                    {calculatedResults.schoolName}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-4">
                  <div className="text-white/60 text-sm mb-1">Validation Status</div>
                  <div className="text-white font-semibold text-lg">
                    {calculatedResults.validation.summary}
                  </div>
                </div>
              </div>

              {/* Traditional Scores */}
              <div className="bg-white/5 rounded-lg p-4 mb-4">
                <h3 className="text-white font-semibold mb-3">Traditional Scores (0-100)</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <div className="text-white/60">Total</div>
                    <div className="text-white font-bold text-lg">{calculatedResults.totalScore}</div>
                  </div>
                  <div>
                    <div className="text-white/60">Academic</div>
                    <div className="text-white font-bold">{calculatedResults.academicFit}/30</div>
                  </div>
                  <div>
                    <div className="text-white/60">Financial</div>
                    <div className="text-white font-bold">{calculatedResults.financialFit}/25</div>
                  </div>
                  <div>
                    <div className="text-white/60">Program</div>
                    <div className="text-white font-bold">{calculatedResults.programFit}/20</div>
                  </div>
                  <div>
                    <div className="text-white/60">Campus</div>
                    <div className="text-white font-bold">{calculatedResults.campusFit}/15</div>
                  </div>
                  <div>
                    <div className="text-white/60">Outcomes</div>
                    <div className="text-white font-bold">{calculatedResults.outcomesFit}/10</div>
                  </div>
                  <div>
                    <div className="text-white/60">Activity</div>
                    <div className="text-white font-bold">{calculatedResults.activityFit}/10</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Scores Display */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                4. Enhanced Score Breakdown (V2)
              </h2>
              <ScoreBreakdown
                enhancedScores={calculatedResults.enhancedScores}
                onDimensionClick={handleDimensionClick}
              />
            </div>

            {/* Validation Details */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                5. Validation Checks
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(calculatedResults.validation.checks).map(([check, passed]) => (
                  <div
                    key={check}
                    className={`p-3 rounded-lg ${
                      passed ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'
                    }`}
                  >
                    <span className="text-white">
                      {passed ? '✅' : '❌'} {check.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw Data Toggle */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-white">
                  6. Raw Data (Debug)
                </h2>
                <button
                  onClick={() => setShowRawData(!showRawData)}
                  className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {showRawData ? 'Hide' : 'Show'} Raw Data
                </button>
              </div>
              {showRawData && (
                <pre className="bg-black/30 text-green-400 p-4 rounded-lg overflow-auto text-xs max-h-96">
                  {JSON.stringify(calculatedResults, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* Testing Checklist */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
          <h2 className="text-2xl font-bold text-white mb-4">
            QA Testing Checklist
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-white/80 text-sm">
            <div>
              <h3 className="font-semibold text-white mb-2">Functional Tests</h3>
              <ul className="space-y-1">
                <li>□ Student selection works</li>
                <li>□ School selection works</li>
                <li>□ Calculate button triggers calculation</li>
                <li>□ Results display after calculation</li>
                <li>□ Traditional scores show correctly</li>
                <li>□ Enhanced scores show correctly</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Data Validation</h3>
              <ul className="space-y-1">
                <li>□ No NaN values in results</li>
                <li>□ No Infinity values</li>
                <li>□ Scores within valid ranges</li>
                <li>□ Letter grades assigned correctly</li>
                <li>□ Emojis match grades</li>
                <li>□ Breakdown data present</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">UI/UX Tests</h3>
              <ul className="space-y-1">
                <li>□ ScoreBreakdown renders</li>
                <li>□ Progress bars animate</li>
                <li>□ Info buttons clickable</li>
                <li>□ Dimension click shows toast</li>
                <li>□ Colors match score levels</li>
                <li>□ Responsive on mobile</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Edge Cases</h3>
              <ul className="space-y-1">
                <li>□ Low-income student + expensive school</li>
                <li>□ High achiever + safety school</li>
                <li>□ First-gen + supportive school</li>
                <li>□ STEM student + liberal arts</li>
                <li>□ Out-of-state tuition impact</li>
                <li>□ Major mismatch scenarios</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Performance</h3>
              <ul className="space-y-1">
                <li>□ Calculation completes quickly</li>
                <li>□ No console errors</li>
                <li>□ UI remains responsive</li>
                <li>□ Multiple calculations work</li>
                <li>□ Memory doesn't leak</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-2">Integration</h3>
              <ul className="space-y-1">
                <li>□ Service layer works</li>
                <li>□ Component receives data</li>
                <li>□ Callback handlers work</li>
                <li>□ State updates correctly</li>
                <li>□ Re-calculation works</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestE2EFlow;
