package com.smartelephant.config;

import com.smartelephant.security.CsrfCookieFilter;
import com.smartelephant.security.SpaCsrfTokenRequestHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

/**
 * Parent login with a session cookie (sessions live in Postgres, see V7) - not JWT:
 * one domain, and logout / account deletion must take effect at once.
 * Decisions: claude/AUTH_DECISIONS.md in the Smart Elephant project.
 *
 * Paths here are relative to the /api context path.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** AuthController saves the logged-in parent into the session through it. */
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityContextRepository contextRepository)
            throws Exception {
        // The React app reads XSRF-TOKEN and sends it back in X-XSRF-TOKEN.
        // Path "/" (not "/api"), so the page itself can read the cookie.
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookiePath("/");

        http
                // Uses the CORS rules from CorsConfig (Vite dev server on another port)
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                .addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
                .securityContext(context -> context.securityContextRepository(contextRepository))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/me", "/auth/account").authenticated()
                        // Managing child profiles: only a logged-in parent
                        .requestMatchers(HttpMethod.GET, "/children").authenticated()
                        .requestMatchers(HttpMethod.POST, "/children").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/children/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/children/*").authenticated()
                        // Game endpoints are open to guests too; ChildAccess checks whose child it is
                        .anyRequest().permitAll())
                // Not logged in -> plain 401 (no redirect to a login page: this is a JSON API)
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // POST /api/auth/logout: drops the session, answers 204
                .logout(logout -> logout
                        .logoutUrl("/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable);

        return http.build();
    }
}
