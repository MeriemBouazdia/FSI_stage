BEGIN;

ALTER TABLE public.transmissions
  ADD COLUMN IF NOT EXISTS admin_comment TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.transmissions
    WHERE status NOT IN ('sent','pending','processing','processed','rejected')
  ) THEN
    RAISE EXCEPTION 'Cannot add transmissions status constraint: unsupported existing status.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_transmissions_workflow_status'
      AND conrelid = 'public.transmissions'::regclass
  ) THEN
    ALTER TABLE public.transmissions
      ADD CONSTRAINT chk_transmissions_workflow_status
      CHECK (status IN ('sent','pending','processing','processed','rejected'));
  END IF;
END $$;

ALTER TABLE public.supervisor_assignments
  ADD COLUMN IF NOT EXISTS progression SMALLINT NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.supervisor_assignments
    WHERE progression NOT BETWEEN 0 AND 100
  ) THEN
    RAISE EXCEPTION 'Cannot add progression constraint: existing value outside 0-100.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_supervisor_assignments_progression'
      AND conrelid = 'public.supervisor_assignments'::regclass
  ) THEN
    ALTER TABLE public.supervisor_assignments
      ADD CONSTRAINT chk_supervisor_assignments_progression
      CHECK (progression BETWEEN 0 AND 100);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_transmissions_sent_at
  ON public.transmissions(sent_at DESC);

COMMIT;
