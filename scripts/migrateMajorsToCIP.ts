/**
 * Migration script to map existing majors to CIP codes.
 *
 * Usage (recommended):
 *   npx tsx scripts/migrateMajorsToCIP.ts
 *
 * Alternative (if ts-node is installed):
 *   node --loader ts-node/esm scripts/migrateMajorsToCIP.ts
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getCIPFromMajor } from '../src/utils/cipLookup';
import { MAJOR_MAP } from '../src/utils/majorMapping';
import { MAJORS_BY_CAREER_PATH, RELATED_MAJOR_FIELDS } from '../src/utils/constants/majors.js';
import { FIELD_RELATIONSHIPS } from '../src/services/matching/constants/fieldRelationships';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  values.forEach((value) => {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    result.push(trimmed);
  });
  return result;
}

function flattenRecordValues(record: Record<string, string[]>): string[] {
  return Object.values(record).flat();
}

function collectFromMajorSelectionCards(): string[] {
  const filePath = path.resolve(rootDir, 'src/components/profile/MajorSelectionCards.tsx');
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(/const MAJOR_OPTIONS[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
  if (!match) {
    return [];
  }

  const block = match[1];
  const stringMatches = [
    ...block.matchAll(/'([^']+)'/g),
    ...block.matchAll(/"([^"]+)"/g),
  ].map((m) => m[1]);

  const careerPathKeys = new Set([
    ...Object.keys(MAJOR_MAP),
    ...Object.keys(MAJORS_BY_CAREER_PATH),
  ]);

  return stringMatches.filter((value) => !careerPathKeys.has(value));
}

function collectAllMajors(): string[] {
  const majors: string[] = [];

  majors.push(...flattenRecordValues(MAJOR_MAP));
  majors.push(...flattenRecordValues(MAJORS_BY_CAREER_PATH));
  majors.push(...Object.keys(RELATED_MAJOR_FIELDS));
  majors.push(...flattenRecordValues(RELATED_MAJOR_FIELDS));
  majors.push(...Object.keys(FIELD_RELATIONSHIPS));
  majors.push(...flattenRecordValues(FIELD_RELATIONSHIPS));
  majors.push(...collectFromMajorSelectionCards());

  return dedupe(majors);
}

function generateMigrationReport() {
  const allMajors = collectAllMajors().sort((a, b) => a.localeCompare(b));
  const mapped: { major: string; cipCode: string; cipTitle: string }[] = [];
  const unmapped: string[] = [];

  allMajors.forEach((major) => {
    const cip = getCIPFromMajor(major);
    if (cip) {
      mapped.push({ major, cipCode: cip.code, cipTitle: cip.title });
    } else {
      unmapped.push(major);
    }
  });

  const coverage = allMajors.length > 0
    ? Math.round((mapped.length / allMajors.length) * 100)
    : 0;

  console.log('=== CIP MAPPING REPORT ===\n');
  console.log(`Total majors: ${allMajors.length}`);
  console.log(`Mapped: ${mapped.length} (${coverage}%)`);
  console.log(`Unmapped: ${unmapped.length}\n`);

  console.log('--- MAPPED MAJORS ---');
  mapped.forEach((m) =>
    console.log(`  ${m.major} -> ${m.cipCode} (${m.cipTitle})`)
  );

  console.log('\n--- UNMAPPED MAJORS (need manual mapping) ---');
  unmapped.forEach((m) => console.log(`  ${m}`));

  return { mapped, unmapped };
}

generateMigrationReport();
