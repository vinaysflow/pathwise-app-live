-- Migration: formalize_profile_columns
--
-- Purpose: Document and create all profile columns the app depends on.
--
-- Context: The app writes 14 profile fields to the users table.
-- 7 existed (added manually via Supabase dashboard).
-- 7 did NOT exist — writes were silently dropped by PostgREST.
-- This migration formalizes all 14 so they survive fresh instances
-- AND fixes the 7 missing columns so data stops being lost.
--
-- Safe to run on live: IF NOT EXISTS skips existing columns.
-- Fixes on live: Creates the 7 missing columns, enabling data persistence.
--
-- Verified against live DB via information_schema query on 2026-01-12.
-- Re-verified after execution: all 14 columns confirmed present.

-- ============================================
-- GROUP 1: Already existed in live DB (no-op on live, creates on fresh)
-- Types verified via information_schema query
-- ============================================
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS budget TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS major TEXT[];
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS gpa_range JSONB;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS test_score_range JSONB;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS profile_complete BOOLEAN DEFAULT false;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS quick_profile BOOLEAN;

-- ============================================
-- GROUP 2: Were missing from live DB (created on live 2026-01-12)
-- Writes to these columns were previously silently dropped by PostgREST.
-- Types chosen to match what the application code writes.
-- ============================================
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS interests JSONB;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS test_type TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS family_income TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS demographics TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS first_generation BOOLEAN;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS awards JSONB;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS financial_need_level TEXT;
