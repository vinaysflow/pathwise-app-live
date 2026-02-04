ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS migrated_from_guest boolean DEFAULT false;
