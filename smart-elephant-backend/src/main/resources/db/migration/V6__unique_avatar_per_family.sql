-- One avatar per family: a child who cannot read recognizes himself by the avatar,
-- so two siblings must never share one. The service checks first and answers 409 AVATAR_TAKEN;
-- this index is the safety net for two requests at the same moment.
-- Guests have no parent and no avatar, so they are left out.
CREATE UNIQUE INDEX ux_children_parent_avatar
    ON children (parent_id, avatar) WHERE NOT is_guest;
