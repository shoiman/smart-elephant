package com.smartelephant.security;

import java.io.Serializable;
import java.security.Principal;

/**
 * The logged-in parent, kept in the session (serialized into spring_session_attributes).
 * Only the id: no email or other personal data in the session table.
 * getName() is stored as spring_session.principal_name, so all sessions of an account
 * can be found (e.g. to log out everywhere when the account is deleted).
 */
public record ParentPrincipal(long parentId) implements Principal, Serializable {

    @Override
    public String getName() {
        return String.valueOf(parentId);
    }
}
