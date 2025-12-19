/**
 * Honeypot - LEGO Brick Tests (TDD Cycle 2)
 *
 * Tests for honeypot field generation and validation.
 * Following TDD RED-GREEN-REFACTOR cycle.
 *
 * Component Requirements:
 * - Pure functions (no side effects)
 * - Defensive programming (null checks, type validation)
 * - Single responsibility (ONLY honeypot logic)
 * - Predictable behavior (same input = same output)
 *
 * Test Coverage:
 * - Tests 13-18: Honeypot utility functions
 * - Tests 19-21: useHoneypot React hook (separate test file)
 */

import { describe, it, expect } from 'vitest';
import {
  generateHoneypotField,
  validateHoneypot,
  isBot,
  type HoneypotField,
} from '../honeypot';

describe('Honeypot - LEGO Brick Tests', () => {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 13 - generateHoneypotField() creates valid field config
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should generate honeypot field with unique name and timestamp', () => {
    const field1 = generateHoneypotField();
    const field2 = generateHoneypotField();

    // Each field should have required properties
    expect(field1).toHaveProperty('name');
    expect(field1).toHaveProperty('value');
    expect(field1).toHaveProperty('timestamp');
    expect(field1).toHaveProperty('styles');

    // Names should be unique (contain random component)
    expect(field1.name).toBeTruthy();
    expect(field2.name).toBeTruthy();
    expect(field1.name).not.toBe(field2.name);

    // Timestamps should be close to current time
    const now = Date.now();
    expect(field1.timestamp).toBeGreaterThan(now - 1000);
    expect(field1.timestamp).toBeLessThanOrEqual(now);

    // Styles should hide the field
    expect(field1.styles).toMatchObject({
      position: 'absolute',
      left: '-9999px',
      opacity: 0,
      pointerEvents: 'none',
    });
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 14 - validateHoneypot() returns true when field is empty
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should validate honeypot as legitimate when field is empty', () => {
    const field = generateHoneypotField();
    const userValue = ''; // Human user left field empty

    const result = validateHoneypot(field, userValue);

    expect(result.isValid).toBe(true);
    expect(result.reason).toBeUndefined();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 15 - validateHoneypot() returns false when field is filled
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should detect bot when honeypot field is filled', () => {
    const field = generateHoneypotField();
    const userValue = 'bot-filled-this'; // Bot filled the hidden field

    const result = validateHoneypot(field, userValue);

    expect(result.isValid).toBe(false);
    expect(result.reason).toBe('honeypot_filled');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 16 - validateHoneypot() detects submission too fast (<2s)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should detect bot when form submitted too quickly', () => {
    const field = generateHoneypotField();
    // Simulate immediate submission (bot behavior)
    field.timestamp = Date.now(); // Set timestamp to now

    const result = validateHoneypot(field, '', Date.now() + 500); // Submitted 500ms later

    expect(result.isValid).toBe(false);
    expect(result.reason).toBe('too_fast');
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 17 - validateHoneypot() allows legitimate users (>2s delay)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should allow legitimate users who take time to fill form', () => {
    const field = generateHoneypotField();
    field.timestamp = Date.now() - 5000; // Simulate 5 seconds ago

    const result = validateHoneypot(field, '', Date.now()); // Submitted now

    expect(result.isValid).toBe(true);
    expect(result.reason).toBeUndefined();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 18 - isBot() helper function for quick validation
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should provide isBot() helper for quick bot detection', () => {
    const field = generateHoneypotField();

    // Bot: Filled field
    expect(isBot(field, 'bot-value')).toBe(true);

    // Bot: Too fast submission
    field.timestamp = Date.now();
    expect(isBot(field, '', Date.now() + 500)).toBe(true);

    // Human: Empty field + reasonable time
    field.timestamp = Date.now() - 5000;
    expect(isBot(field, '', Date.now())).toBe(false);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 19 - Handles null/undefined inputs gracefully
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should handle null/undefined inputs defensively', () => {
    const field = generateHoneypotField();

    // Undefined value should be treated as empty (valid)
    expect(validateHoneypot(field, undefined as any).isValid).toBe(true);

    // Null value should be treated as empty (valid)
    expect(validateHoneypot(field, null as any).isValid).toBe(true);

    // Missing submitTime should use current time
    expect(validateHoneypot(field, '').isValid).toBe(true);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 20 - Handles whitespace-only values as filled
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should detect bots that fill field with whitespace', () => {
    const field = generateHoneypotField();

    // Whitespace-only values should be detected as bot
    expect(validateHoneypot(field, '   ').isValid).toBe(false);
    expect(validateHoneypot(field, '\t\n').isValid).toBe(false);
    expect(validateHoneypot(field, ' \t ').isValid).toBe(false);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 21 - Field name includes realistic names
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should generate realistic field names to fool bots', () => {
    const field = generateHoneypotField();

    // Field name should look like a real field
    const realisticNames = ['email', 'phone', 'name', 'address', 'city', 'zip', 'company'];
    const containsRealisticName = realisticNames.some((name) =>
      field.name.toLowerCase().includes(name)
    );

    expect(containsRealisticName).toBe(true);
  });
});
