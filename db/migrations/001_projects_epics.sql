-- Projects and epics. Apply only to a development database.
-- Duplicate names are allowed. Rows are not hard-deleted; projects use archived_at.

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT projects_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT projects_name_length CHECK (char_length(name) <= 120),
  CONSTRAINT projects_description_length CHECK (char_length(description) <= 4000)
);

CREATE TABLE epics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT epics_title_not_blank CHECK (length(btrim(title)) > 0),
  CONSTRAINT epics_title_length CHECK (char_length(title) <= 120),
  CONSTRAINT epics_description_length CHECK (char_length(description) <= 4000),
  CONSTRAINT epics_priority_check CHECK (priority IN ('low', 'medium', 'high', 'critical'))
);

CREATE INDEX epics_project_id_idx ON epics (project_id);
