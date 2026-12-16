package com.smartelephant.security;

import com.smartelephant.service.GuestService;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;

/**
 * Who sends the current request: a logged-in parent and/or the guest child of the session.
 * A separate bean so ChildAccess can be tested without a real request.
 */
@Component
public class CurrentVisitor {

    /** Id of the logged-in parent; empty for a guest or an anonymous visitor */
    public Optional<Long> parentId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof ParentPrincipal parent) {
            return Optional.of(parent.parentId());
        }
        return Optional.empty();
    }

    /** Id of the guest child started in this session ("Play now"); empty if there is none */
    public Optional<Long> guestChildId() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return Optional.empty();
        }
        HttpSession session = attributes.getRequest().getSession(false); // never creates a session
        if (session == null) {
            return Optional.empty();
        }
        return Optional.ofNullable((Long) session.getAttribute(GuestService.GUEST_CHILD_ATTRIBUTE));
    }
}
