-- Parent accounts and child profiles (registration, first release).
-- Decisions: claude/AUTH_DECISIONS.md in the Smart Elephant project.

-- 1. Remove all test data. Every existing child has no parent, and after this
--    migration a non-guest child must have one. The delete cascades to
--    game_sessions -> answers, progress and child_stickers.
DELETE FROM children;

-- 2. Parent accounts: one account per family
CREATE TABLE parents (
    id                     BIGSERIAL    PRIMARY KEY,
    email                  VARCHAR(254) NOT NULL,  -- stored lower-cased; 254 = max length of an email address
    password_hash          VARCHAR(100) NOT NULL,  -- BCrypt hash, never the password itself
    privacy_consent_at     TIMESTAMP    NOT NULL,  -- when the parent accepted the privacy policy
    privacy_policy_version VARCHAR(20)  NOT NULL,  -- which version of the policy was accepted
    created_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Case-insensitive uniqueness: Nata@x.com and nata@x.com are the same account
CREATE UNIQUE INDEX ux_parents_email ON parents (LOWER(email));

-- 3. Child profiles
-- Deleting a parent account deletes the children and, through them, all their data
ALTER TABLE children ADD COLUMN parent_id BIGINT REFERENCES parents(id) ON DELETE CASCADE;
-- Guest = temporary child of a not registered visitor; removed by a cleanup job after 24 hours
ALTER TABLE children ADD COLUMN is_guest BOOLEAN NOT NULL DEFAULT FALSE;
-- Avatar code chosen by the parent (the set itself comes from the designer)
ALTER TABLE children ADD COLUMN avatar VARCHAR(50);
-- Optional birth month and year instead of an age that goes stale
ALTER TABLE children ADD COLUMN birth_year  SMALLINT CHECK (birth_year BETWEEN 2000 AND 2100);
ALTER TABLE children ADD COLUMN birth_month SMALLINT CHECK (birth_month BETWEEN 1 AND 12);
-- Answer level per child (was per device in localStorage)
ALTER TABLE children ADD COLUMN answer_level VARCHAR(10) NOT NULL DEFAULT 'toddler'
    CHECK (answer_level IN ('toddler', 'middle', 'older'));

-- Age is replaced by the optional birth date; the 2-6 limit goes with it
ALTER TABLE children DROP COLUMN age;
-- A guest has no name; a registered child must have one (see ck_children_owner)
ALTER TABLE children ALTER COLUMN name DROP NOT NULL;

-- A child is either a guest without a parent, or a registered child with a parent, a name and an avatar
ALTER TABLE children ADD CONSTRAINT ck_children_owner CHECK (
    (is_guest AND parent_id IS NULL)
    OR (NOT is_guest AND parent_id IS NOT NULL AND name IS NOT NULL AND avatar IS NOT NULL)
);
-- A month without a year means nothing
ALTER TABLE children ADD CONSTRAINT ck_children_birth_month_needs_year
    CHECK (birth_month IS NULL OR birth_year IS NOT NULL);

-- "Children of this parent" - the most frequent query after login
CREATE INDEX idx_children_parent_id ON children (parent_id);
-- The guest cleanup job looks only at guests, so the partial index stays tiny
CREATE INDEX idx_children_guest_created ON children (created_at) WHERE is_guest;
