package com.smartelephant.controller;

import com.smartelephant.model.dto.LoginRequest;
import com.smartelephant.model.dto.MeResponse;
import com.smartelephant.model.dto.RegisterRequest;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.security.ParentPrincipal;
import com.smartelephant.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Parent registration and login.
 * POST /api/auth/logout is handled by Spring Security (see SecurityConfig).
 * All POSTs need the X-XSRF-TOKEN header (value of the XSRF-TOKEN cookie).
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final SecurityContextRepository securityContextRepository;

    /**
     * Create an account and log in right away (the next screen is the first child profile)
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

    /** Puts the parent into the session; the session cookie goes out with this response. */
    private void startSession(Parent parent, HttpServletRequest request, HttpServletResponse response) {
        // A session that existed before login (e.g. a guest's) gets a new id: protects from session fixation
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                new ParentPrincipal(parent.getId()), null, List.of(new SimpleGrantedAuthority("ROLE_PARENT")));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }
}
