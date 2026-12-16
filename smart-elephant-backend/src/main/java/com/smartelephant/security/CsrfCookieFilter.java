package com.smartelephant.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Spring Security creates the CSRF token lazily, only when something reads it.
 * The React app never renders a server page, so this filter reads the token on every request:
 * then the XSRF-TOKEN cookie is set on the first response (e.g. GET /auth/me) and the app
 * can send it with its first POST.
 */
public final class CsrfCookieFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        CsrfToken csrfToken = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        if (csrfToken != null) {
            csrfToken.getToken(); // loads the token, so the repository writes the cookie
        }
        filterChain.doFilter(request, response);
    }
}
