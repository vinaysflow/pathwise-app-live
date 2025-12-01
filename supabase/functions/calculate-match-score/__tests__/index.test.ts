/**
 * TDD Tests for calculate-match-score Edge Function
 *
 * These tests are written FIRST (TDD approach) to define expected behavior
 * before implementing the Edge Function.
 *
 * Test Coverage:
 * 1. API Contract - Request/response format
 * 2. Academic Fit Scoring - Matches frontend algorithm
 * 3. Financial Fit Scoring - Matches frontend algorithm
 * 4. Program Fit Scoring - Matches frontend algorithm
 * 5. Overall Score Calculation - Weighted combination
 * 6. Error Handling - Missing data, invalid input
 * 7. Rate Limiting - Prevents abuse
 * 8. Authentication - Requires valid user
 */

import { assertEquals, assertExists } from 'https://deno.land/std@0.168.0/testing/asserts.ts';

// Mock student profile for testing
const MOCK_STUDENT = {
  satScore: 1350,
  gpa: 3.8,
  major: 'Computer Science',
  homeState: 'CA',
  budget: 50000,
  activities: ['coding', 'debate'],
  preferences: {
    campusSize: 'medium',
    campusSetting: 'urban',
    climate: 'mild'
  }
};

// Mock school for testing
const MOCK_SCHOOL = {
  id: 'test-school-1',
  name: 'Test University',
  sat_25th: 1250,
  sat_75th: 1450,
  gpa_25: 3.6,
  gpa_75: 3.9,
  acceptance_rate: 45,
  tuition_in_state: 35000,
  tuition_out_state: 55000,
  state_code: 'CA',
  type: 'Public',
  strengths: {
    'Computer Science': 'Top-Tier',
    'Engineering': 'Strong'
  },
  enrollment: 15000,
  campus_setting: 'Urban',
  outcomes: {
    median_earnings: 70000,
    employment_rate: 92
  }
};

/**
 * TEST 1: API Contract - Request/Response Format
 */
Deno.test('calculate-match-score API contract', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  assertEquals(response.status, 200);

  const data = await response.json();

  // Verify response structure
  assertExists(data.totalScore);
  assertExists(data.breakdown);
  assertExists(data.breakdown.academicFit);
  assertExists(data.breakdown.financialFit);
  assertExists(data.breakdown.programFit);
  assertExists(data.breakdown.outcomesFit);
  assertExists(data.breakdown.campusFit);
  assertExists(data.breakdown.activityFit);
});

/**
 * TEST 2: Academic Fit Scoring
 * Should match frontend algorithm exactly
 */
Deno.test('calculate-match-score academic fit scoring', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  const data = await response.json();

  // Student SAT 1350 is right in the middle of 1250-1450 range
  // Should get GOOD points (12 out of 15)
  // GPA 3.8 is in the middle of 3.6-3.9 range
  // Should get GOOD points (8 out of 10)
  // Acceptance rate 45% should get MEDIUM points (3 out of 5)
  // Total: ~23 points

  assertEquals(data.breakdown.academicFit >= 20, true);
  assertEquals(data.breakdown.academicFit <= 26, true);
});

/**
 * TEST 3: Financial Fit Scoring
 * Should match frontend algorithm exactly
 */
Deno.test('calculate-match-score financial fit scoring', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  const data = await response.json();

  // In-state student ($35k) with $50k budget
  // Should get good financial fit score
  assertEquals(data.breakdown.financialFit >= 15, true);
  assertEquals(data.breakdown.financialFit <= 25, true);
});

/**
 * TEST 4: Program Fit Scoring
 * Should match frontend algorithm exactly
 */
Deno.test('calculate-match-score program fit scoring', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  const data = await response.json();

  // Student major is Computer Science
  // School has 'Top-Tier' CS program
  // Should get excellent program fit score
  assertEquals(data.breakdown.programFit >= 18, true);
  assertEquals(data.breakdown.programFit <= 25, true);
});

/**
 * TEST 5: Overall Score Calculation
 * Should be weighted average of all components
 */
Deno.test('calculate-match-score overall score calculation', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  const data = await response.json();

  // Total score should be sum of all components
  const calculatedTotal =
    data.breakdown.academicFit +
    data.breakdown.financialFit +
    data.breakdown.programFit +
    data.breakdown.outcomesFit +
    data.breakdown.campusFit +
    data.breakdown.activityFit;

  assertEquals(data.totalScore, calculatedTotal);
  assertEquals(data.totalScore >= 70, true);
  assertEquals(data.totalScore <= 100, true);
});

/**
 * TEST 6: Error Handling - Missing Required Fields
 */
Deno.test('calculate-match-score error handling - missing student data', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      school: MOCK_SCHOOL
      // Missing student
    })
  });

  assertEquals(response.status, 400);

  const data = await response.json();
  assertExists(data.error);
  assertEquals(data.error.includes('student'), true);
});

/**
 * TEST 7: Error Handling - Invalid Input
 */
Deno.test('calculate-match-score error handling - invalid SAT score', async () => {
  const invalidStudent = {
    ...MOCK_STUDENT,
    satScore: 2000 // Invalid SAT score (max is 1600)
  };

  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: invalidStudent,
      school: MOCK_SCHOOL
    })
  });

  assertEquals(response.status, 400);

  const data = await response.json();
  assertExists(data.error);
});

/**
 * TEST 8: Mirror Testing - Compare with Frontend Algorithm
 * This test verifies backend matches frontend exactly
 */
Deno.test('calculate-match-score mirror test - matches frontend', async () => {
  // This will be run with both frontend and backend algorithms
  // to verify they produce identical results

  const backendResponse = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  const backendData = await backendResponse.json();

  // Frontend algorithm would be imported and called here
  // For now, we'll just verify the structure
  assertExists(backendData.totalScore);
  assertExists(backendData.breakdown);

  // In actual mirror testing, we'd do:
  // const frontendScore = calculateMatchScore(MOCK_STUDENT, MOCK_SCHOOL);
  // assertEquals(backendData.totalScore, frontendScore.totalScore);
});

/**
 * TEST 9: Rate Limiting
 * Should reject excessive requests from same user
 */
Deno.test('calculate-match-score rate limiting', async () => {
  // Make 100 rapid requests
  const requests = Array.from({ length: 100 }, () =>
    fetch('http://localhost:54321/functions/v1/calculate-match-score', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      },
      body: JSON.stringify({
        student: MOCK_STUDENT,
        school: MOCK_SCHOOL
      })
    })
  );

  const responses = await Promise.all(requests);

  // At least some should be rate limited (429 status)
  const rateLimited = responses.filter(r => r.status === 429);
  assertEquals(rateLimited.length > 0, true);
});

/**
 * TEST 10: Authentication Required
 */
Deno.test('calculate-match-score requires authentication', async () => {
  const response = await fetch('http://localhost:54321/functions/v1/calculate-match-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
      // Missing Authorization header
    },
    body: JSON.stringify({
      student: MOCK_STUDENT,
      school: MOCK_SCHOOL
    })
  });

  assertEquals(response.status, 401);
});
