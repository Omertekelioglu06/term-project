-- Requirements, test scenarios, sprints, and run history.
-- Existing project and epic rows are left in place.

CREATE TABLE requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  epic_id UUID NOT NULL REFERENCES epics (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  acceptance_criteria TEXT NOT NULL DEFAULT '',
  content_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT requirements_title_not_blank CHECK (length(btrim(title)) > 0),
  CONSTRAINT requirements_title_length CHECK (char_length(title) <= 120),
  CONSTRAINT requirements_description_length CHECK (char_length(description) <= 4000),
  CONSTRAINT requirements_criteria_length CHECK (char_length(acceptance_criteria) <= 4000),
  CONSTRAINT requirements_version_positive CHECK (content_version >= 1)
);

CREATE TABLE test_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id UUID NOT NULL REFERENCES requirements (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  definition_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT test_scenarios_title_not_blank CHECK (length(btrim(title)) > 0),
  CONSTRAINT test_scenarios_title_length CHECK (char_length(title) <= 120),
  CONSTRAINT test_scenarios_version_positive CHECK (definition_version >= 1)
);

CREATE TABLE test_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id UUID NOT NULL REFERENCES test_scenarios (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  instruction TEXT NOT NULL,
  expected_result TEXT NOT NULL,
  CONSTRAINT test_steps_position_positive CHECK (position >= 1),
  CONSTRAINT test_steps_instruction_not_blank CHECK (length(btrim(instruction)) > 0),
  CONSTRAINT test_steps_expected_not_blank CHECK (length(btrim(expected_result)) > 0),
  CONSTRAINT test_steps_instruction_length CHECK (char_length(instruction) <= 2000),
  CONSTRAINT test_steps_expected_length CHECK (char_length(expected_result) <= 2000),
  CONSTRAINT test_steps_scenario_position_unique UNIQUE (scenario_id, position)
);

CREATE TABLE sprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal TEXT NOT NULL DEFAULT '',
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sprints_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT sprints_name_length CHECK (char_length(name) <= 120),
  CONSTRAINT sprints_goal_length CHECK (char_length(goal) <= 4000),
  CONSTRAINT sprints_dates CHECK (ends_on >= starts_on),
  CONSTRAINT sprints_status_check CHECK (status IN ('planned', 'active', 'completed'))
);

CREATE TABLE sprint_requirements (
  sprint_id UUID NOT NULL REFERENCES sprints (id) ON DELETE CASCADE,
  requirement_id UUID NOT NULL REFERENCES requirements (id) ON DELETE CASCADE,
  PRIMARY KEY (sprint_id, requirement_id)
);

CREATE TABLE test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id UUID NOT NULL REFERENCES test_scenarios (id) ON DELETE CASCADE,
  requirement_version INTEGER NOT NULL,
  scenario_version INTEGER NOT NULL,
  title_snapshot TEXT NOT NULL,
  status TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT test_runs_version_positive CHECK (requirement_version >= 1 AND scenario_version >= 1),
  CONSTRAINT test_runs_status_check CHECK (status IN ('not_run', 'in_progress', 'passed', 'failed'))
);

CREATE TABLE test_run_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_run_id UUID NOT NULL REFERENCES test_runs (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  instruction_snapshot TEXT NOT NULL,
  expected_result_snapshot TEXT NOT NULL,
  result TEXT NOT NULL DEFAULT 'not_run',
  actual_result TEXT NOT NULL DEFAULT '',
  CONSTRAINT test_run_steps_position_positive CHECK (position >= 1),
  CONSTRAINT test_run_steps_result_check CHECK (result IN ('not_run', 'passed', 'failed')),
  CONSTRAINT test_run_steps_actual_length CHECK (char_length(actual_result) <= 4000),
  CONSTRAINT test_run_steps_run_position_unique UNIQUE (test_run_id, position)
);

CREATE INDEX requirements_epic_id_idx ON requirements (epic_id);
CREATE INDEX test_scenarios_requirement_id_idx ON test_scenarios (requirement_id);
CREATE INDEX test_steps_scenario_position_idx ON test_steps (scenario_id, position);
CREATE INDEX sprints_project_id_idx ON sprints (project_id);
CREATE INDEX test_runs_scenario_started_idx ON test_runs (scenario_id, started_at DESC);
