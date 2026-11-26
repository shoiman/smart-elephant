package com.smartelephant.controller;

import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.DeleteAccountRequest;
import com.smartelephant.model.dto.GuestRequest;
import com.smartelephant.model.dto.LoginRequest;
import com.smartelephant.model.dto.MeResponse;
import com.smartelephant.model.dto.RegisterRequest;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.security.ParentPrincipal;
import com.smartelephant.service.AuthService;
import com.smartelephant.service.GuestService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;

/**
 * Parent registration and login, guest play.
 * POST /api/auth/logout is handled by Spring Security (see SecurityConfig).
 * All POSTs need the X-XSRF-TOKEN header (value of the XSRF-TOKEN cookie).
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final GuestService guestService;
    private final SecurityContextRepository securityContextRepository;
    /** Spring Session JDBC: finds all sessions of an account by spring_session.principal_name */
    private final FindByIndexNameSessionRepository<? extends Session> sessionRepository;
    /** Parent session: 90 days without activity (spring.session.timeout) */
    private final Duration parentSessionTimeout;

    public AuthController(AuthService authService,
                          GuestService guestService,
                          SecurityContextRepository securityContextRepository,
                          FindByIndexNameSessionRepository<? extends Session> sessionRepository,
                          @Value("${spring.session.timeout}") Duration parentSessionTimeout) {
        this.authService = authService;
        this.guestService = guestService;
        this.securityContextRepository = securityContextRepository;
        this.sessionRepository = sessionRepository;
        this.parentSessionTimeout = parentSessionTimeout;
    }

    /**
     * Create an account and log in right away (the next screen is the first child profile).
     * A guest of this session stays in the session: the first profile takes over its stars.
     * POST /api/auth/register  {email, password, privacyConsent}
     */
    @PostMapping("/register")
    public ResponseEntity<MeResponse> register(@RequestBody RegisterRequest body,
                                               HttpServletRequest request, HttpServletResponse response) {
        Parent parent = authService.register(body);
        startSession(parent, request, response);
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.me(parent.getId()));
    }

    /**
     * POST /api/auth/login  {email, password}
     */
    @PostMapping("/login")
    public MeResponse login(@RequestBody LoginRequest body,
                            HttpServletRequest request, HttpServletResponse response) {
        Parent parent = authService.authenticate(body.getEmail(), body.getPassword());
        startSession(parent, request, response);
        return authService.me(parent.getId());
    }

    /**
     * Who is logged in and their children; 401 when nobody is
     * GET /api/auth/me
     */
    @GetMapping("/me")
    public MeResponse me(@AuthenticationPrincipal ParentPrincipal principal) {
        return authService.me(principal.parentId());
    }

    /**
     * Delete the account with all children and their data (privacy policy requirement).
     * Logs the parent out on every device.
     * DELETE /api/auth/account  {password}
     */
    @DeleteMapping("/account")
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal ParentPrincipal principal,
                                              @RequestBody DeleteAccountRequest body,
                                              HttpServletRequest request) {
        authService.deleteAccount(principal.parentId(), body.password());

        // This device: end the session now, so it is not saved again at the end of the request
        HttpSession current = request.getSession(false);
        if (current != null) {
            current.invalidate();
        }
        SecurityContextHolder.clearContext();
        // Other devices (phone, PC): their sessions carry the same principal name
        sessionRepository.findByPrincipalName(principal.getName()).keySet()
                .forEach(sessionRepository::deleteById);

        return ResponseEntity.noContent().build();
    }

    /**
     * "Play now" without registration: the guest child of this session (created on the first call).
     * The guest session expires after 24 hours without activity; the guest itself is removed after 24 hours.
     * POST /api/auth/guest  {language}
     */
    @PostMapping("/guest")
    public ChildResponse guest(@RequestBody(required = false) GuestRequest body, HttpServletRequest request) {
        HttpSession session = request.getSession(true);
        Long guestChildId = (Long) session.getAttribute(GuestService.GUEST_CHILD_ATTRIBUTE);
        ChildResponse guest = guestService.resumeOrCreate(guestChildId, body == null ? null : body.language());
        session.setAttribute(GuestService.GUEST_CHILD_ATTRIBUTE, guest.getId());
        if (!isParentLoggedIn()) {
            session.setMaxInactiveInterval((int) GuestService.GUEST_LIFETIME.toSeconds());
        }
        return guest;
    }

    /** Puts the parent into the session; the session cookie goes out with this response. */
    private void startSession(Parent parent, HttpServletRequest request, HttpServletResponse response) {
        // A session that existed before login (e.g. a guest's) gets a new id: protects from session fixation
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        // A former guest session gets the full parent lifetime
        request.getSession(true).setMaxInactiveInterval((int) parentSessionTimeout.toSeconds());

        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                new ParentPrincipal(parent.getId()), null, List.of(new SimpleGrantedAuthority("ROLE_PARENT")));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }

    private static boolean isParentLoggedIn() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof ParentPrincipal;
    }
}
