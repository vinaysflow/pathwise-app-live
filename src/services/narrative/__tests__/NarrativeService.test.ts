import { describe, it, expect } from 'vitest';
import { NarrativeService } from '../NarrativeService';
import type { NarrativeInput, NarrativeResult } from '../NarrativeService';

describe('NarrativeService', () => {
  // ── Shared fixtures ──────────────────────────────────────

  const grade9Input: NarrativeInput = {
    grade: 9,
    majorInterests: ['Science', 'Technology'],
    activities: ['Robotics club', 'Science fair volunteer', 'Coding bootcamp'],
    goals: ['Explore STEM fields'],
  };

  const grade11Input: NarrativeInput = {
    grade: 11,
    majorInterests: ['Computer Science', 'Data Science'],
    activities: [
      'Founded coding club',
      'Research internship at university lab',
      'Volunteer math tutor',
      'Hackathon organizer',
    ],
    goals: ['Major in CS at a top-20 school', 'Build an AI startup'],
    gpaRange: [3.7, 4.0],
    testType: 'SAT',
  };

  const grade12Input: NarrativeInput = {
    grade: 12,
    majorInterests: ['Environmental Science'],
    activities: [
      'Climate action club president',
      'Published research on local water quality',
      'Sustainability volunteer at community garden',
      'AP Environmental Science top score',
    ],
    goals: ['Study environmental policy', 'Work at the EPA'],
    priorStatement:
      'A student dedicated to environmental stewardship, combining scientific research with community advocacy to drive sustainability.',
  };

  // ── Test 1: Grade 9 → discovery mode ─────────────────────

  it('produces discovery mode with exploratory themes for grade 9', () => {
    const result = NarrativeService.synthesize(grade9Input);

    expect(result.mode).toBe('discovery');
    expect(result.gradeWhenCreated).toBe(9);
    expect(result.themes.length).toBeGreaterThan(0);
    expect(result.themes).toContain('STEM leadership');
    expect(result.confidence).toBeLessThanOrEqual(50); // discovery = low confidence
    expect(result.statement).toBeTruthy();
    expect(result.interviewQuestions.length).toBeGreaterThan(0);
    expect(result.interviewQuestions.length).toBeLessThanOrEqual(5);
  });

  // ── Test 2: Grade 11 → strategic mode with major alignment ─

  it('produces strategic mode with major alignment for grade 11', () => {
    const result = NarrativeService.synthesize(grade11Input);

    expect(result.mode).toBe('strategic');
    expect(result.gradeWhenCreated).toBe(11);
    expect(result.themes.length).toBeGreaterThan(0);
    // Statement should reference the primary major
    expect(result.statement).toContain('Computer Science');
    expect(result.confidence).toBeGreaterThan(40); // strategic base + boosts
    expect(result.interviewQuestions.length).toBeGreaterThan(0);
  });

  // ── Test 3: Grade 12 → execution mode with essay-ready statement ─

  it('produces execution mode with essay-ready statement for grade 12', () => {
    const result = NarrativeService.synthesize(grade12Input);

    expect(result.mode).toBe('execution');
    expect(result.gradeWhenCreated).toBe(12);
    expect(result.themes.length).toBeGreaterThan(0);
    expect(result.themes).toContain('environmental stewardship');
    // With a prior statement, it should reuse it
    expect(result.statement).toContain('environmental stewardship');
    // Execution mode + themes + activities + goals + prior statement = high confidence
    expect(result.confidence).toBeGreaterThanOrEqual(60);
    expect(result.interviewQuestions.length).toBeGreaterThan(0);
  });

  // ── Test 4: Missing activities → graceful fallback ────────

  it('handles missing activities gracefully without crashing', () => {
    const emptyInput: NarrativeInput = {
      grade: 10,
      majorInterests: [],
      activities: [],
      goals: [],
    };

    const result = NarrativeService.synthesize(emptyInput);

    expect(result.mode).toBe('discovery');
    expect(result.gradeWhenCreated).toBe(10);
    expect(result.themes).toEqual([]);
    expect(result.statement).toBeTruthy(); // fallback statement, not empty
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.interviewQuestions.length).toBeGreaterThan(0);
  });

  // ── Test 5: All outputs have required shape ───────────────

  it('all outputs conform to the NarrativeResult shape', () => {
    const inputs: NarrativeInput[] = [grade9Input, grade11Input, grade12Input];

    for (const input of inputs) {
      const result: NarrativeResult = NarrativeService.synthesize(input);

      // Required fields exist and have correct types
      expect(typeof result.statement).toBe('string');
      expect(Array.isArray(result.themes)).toBe(true);
      expect(typeof result.confidence).toBe('number');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(95);
      expect(Array.isArray(result.interviewQuestions)).toBe(true);
      expect(typeof result.gradeWhenCreated).toBe('number');
      expect(['discovery', 'strategic', 'execution']).toContain(result.mode);
    }
  });
});
