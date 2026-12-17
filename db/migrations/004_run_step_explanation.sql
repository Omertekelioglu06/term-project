-- Why a step was marked Passed or Failed.
-- Existing rows stay. The column defaults to empty so current results remain valid.

ALTER TABLE test_run_steps
  ADD COLUMN result_explanation TEXT NOT NULL DEFAULT '';

ALTER TABLE test_run_steps
  ADD CONSTRAINT test_run_steps_explanation_length CHECK (char_length(result_explanation) <= 4000);
