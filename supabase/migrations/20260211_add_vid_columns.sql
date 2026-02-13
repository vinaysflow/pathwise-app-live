-- Migration: add_vid_columns
--
-- Purpose: Add three JSONB columns to public.users for the Vid AI Counselor.
--
-- Context: Vid requires per-user storage for (1) a synthesized positioning
-- statement, (2) a demonstrated-interest activity log, and (3) a compounding
-- behavioral profile (Identity Graph V0).
--
-- Safe to run on live: all statements use ADD COLUMN IF NOT EXISTS.
-- All defaults are NULL or empty JSON — zero backfill, zero impact on
-- existing rows. Existing RLS policies cover these columns automatically.
--
-- Guardrail: This migration adds columns ONLY. It NEVER modifies or drops
-- existing columns, and NEVER changes RLS policies.

-- ============================================
-- Positioning statement: synthesized by Vid from conversational interview.
-- Schema: {statement, lastUpdated, version, ...} (application-defined)
-- ============================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS positioning_statement JSONB DEFAULT NULL;

COMMENT ON COLUMN public.users.positioning_statement
  IS 'Vid AI Counselor: synthesized positioning statement from conversational interview. Schema managed by application code.';

-- ============================================
-- Demonstrated interest log: student college visit / contact tracking.
-- Schema: [{schoolId, schoolName, type, date, notes}, ...]
-- ============================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS demonstrated_interest_log JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.users.demonstrated_interest_log
  IS 'Vid AI Counselor: array of demonstrated-interest events [{schoolId, schoolName, type, date, notes}].';

-- ============================================
-- Identity Graph V0: compounding behavioral profile per user.
-- Schema: {engagementScore, lastCounselorAt, topicsDiscussed,
--          procrastinationSignals, nudgePreference, interactionCount,
--          lastUpdated}
-- ============================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS behavioral_profile JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.users.behavioral_profile
  IS 'Identity Graph V0: compounding behavioral profile built from Vid interaction signals. Schema managed by application code.';
