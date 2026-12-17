-- Epic archive, scenario preconditions, and run completion time.
-- Existing rows stay. New columns have defaults so current writes remain valid.

ALTER TABLE epics
  ADD COLUMN archived_at TIMESTAMPTZ;

ALTER TABLE test_scenarios
  ADD COLUMN precondition TEXT NOT NULL DEFAULT '';

ALTER TABLE test_scenarios
  ADD CONSTRAINT test_scenarios_precondition_length CHECK (char_length(precondition) <= 4000);

ALTER TABLE test_runs
  ADD COLUMN completed_at TIMESTAMPTZ;

CREATE INDEX epics_project_archived_idx ON epics (project_id, archived_at);
