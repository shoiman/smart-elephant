package com.smartelephant.controller;

import com.smartelephant.config.SecurityConfig;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.MeResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.repository.AnimalRepository;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.security.ChildAccess;
import com.smartelephant.security.CurrentVisitor;
import com.smartelephant.service.AuthService;
import com.smartelephant.service.ChildService;
import com.smartelephant.service.GameService;
import com.smartelephant.service.GuestService;
import com.smartelephant.service.HostLineService;
import com.smartelephant.service.ProgressService;
import com.smartelephant.service.QuestionService;
import com.smartelephant.service.StarsService;
import com.smartelephant.service.TtsService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * HTTP layer with the real SecurityConfig: CSRF, the parent's session, logout, error codes.
 * No database: services and repositories are mocks. Paths have no /api prefix (context path is not
 * applied in MockMvc), exactly like the matchers in SecurityConfig.
 *
 * Tests marked @Disabled describe agreed behaviour that the code does not have yet (BUG_xxx).
 * Remove @Disabled when the bug is fixed - the test then guards the fix.
 */
@WebMvcTest(controllers = {
        AuthController.class, AnimalController.class, ProgressController.class, ChildController.class,
        GameController.class, QuestionController.class, AudioController.class})
// The real owner check (ChildAccess + CurrentVisitor) runs over mocked repositories
@Import({SecurityConfig.class, ChildAccess.class, CurrentVisitor.class})
class ApiSecurityWebTest {

    private static final long PARENT_ID = 7L;
    private static final String LOGIN_JSON = "{\"email\":\"mom@example.com\",\"password\":\"elephant123\"}";

    @Autowired
    private MockMvc mvc;

    @MockBean private AuthService authService;
    @MockBean private GuestService guestService;
    @MockBean private AnimalRepository animalRepository;
    @MockBean private ProgressService progressService;
    @MockBean private ChildService childService;
    @MockBean private StarsService starsService;
    @MockBean private GameService gameService;
    @MockBean private QuestionService questionService;
    @MockBean private ChildRepository childRepository;
    @MockBean private GameSessionRepository gameSessionRepository;
    @MockBean private TtsService ttsService;
    @MockBean private HostLineService hostLineService;
    /** AuthController uses it for "sign out everywhere"; the real one needs the database */
    @MockBean private FindByIndexNameSessionRepository<Session> sessionRepository;

    @BeforeEach
    void setUp() {
        Parent parent = Parent.builder().id(PARENT_ID).email("mom@example.com").build();
        when(authService.authenticate(anyString(), anyString())).thenReturn(parent);
        when(authService.me(PARENT_ID)).thenReturn(new MeResponse("mom@example.com", List.of()));
        when(guestService.resumeOrCreate(any(), any()))
                .thenReturn(ChildResponse.builder().id(42L).guest(true).language("he").build());
        when(animalRepository.findAll()).thenReturn(List.of());
    }

    private MockHttpSession login() throws Exception {
        MvcResult result = mvc.perform(withCsrf(post("/auth/login"))
                        .contentType(MediaType.APPLICATION_JSON).content(LOGIN_JSON))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    /**
     * Adds the CSRF cookie and header the way the browser does: GET first, then echo the cookie.
     * Not csrf() from spring-security-test: it swaps the token repository of the shared filter
     * chain for the rest of the class, and the cookie tests below would then see no cookie.
     */
    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder request) throws Exception {
        Cookie token = mvc.perform(get("/animals")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        assertThat(token).as("server issued XSRF-TOKEN").isNotNull();
        return request.cookie(token).header("X-XSRF-TOKEN", token.getValue());
    }

    // --- parent session ---------------------------------------------------------------------------

    @Test
    @DisplayName("/auth/me без входа — 401, а не редирект на страницу логина")
    void meWithoutLoginIs401() throws Exception {
        mvc.perform(get("/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("После входа /auth/me в той же сессии — 200")
    void meAfterLoginIs200() throws Exception {
        MockHttpSession session = login();

        assertThat(session).isNotNull();
        mvc.perform(get("/auth/me").session(session)).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Выход — 204")
    void logoutIs204() throws Exception {
        MockHttpSession session = login();

        mvc.perform(withCsrf(post("/auth/logout")).session(session)).andExpect(status().isNoContent());
        assertThat(session.isInvalid()).as("сессия родителя закрыта").isTrue();
    }

    // --- CSRF -------------------------------------------------------------------------------------

    @Test
    @DisplayName("POST без CSRF-токена — 403, сервис не вызывается")
    void postWithoutCsrfIsRejected() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_JSON))
                .andExpect(status().isForbidden());
        verify(authService, never()).authenticate(anyString(), anyString());
    }

    @Test
    @DisplayName("Ответ ребёнка без CSRF-токена — 403 (чужой сайт не может отвечать за ребёнка)")
    void answerWithoutCsrfIsRejected() throws Exception {
        mvc.perform(post("/games/answer").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Как в браузере: токен из cookie XSRF-TOKEN в заголовке X-XSRF-TOKEN — POST проходит")
    void spaCsrfRoundTrip() throws Exception {
        MvcResult page = mvc.perform(get("/animals")).andExpect(status().isOk()).andReturn();
        Cookie token = page.getResponse().getCookie("XSRF-TOKEN");
        assertThat(token).as("сервер выдал XSRF-TOKEN").isNotNull();
        assertThat(token.isHttpOnly()).as("React должен уметь прочитать cookie").isFalse();

        mvc.perform(post("/auth/guest").cookie(token).header("X-XSRF-TOKEN", token.getValue())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"he\"}"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Неверный X-XSRF-TOKEN — 403")
    void wrongCsrfHeaderIsRejected() throws Exception {
        MvcResult page = mvc.perform(get("/animals")).andReturn();
        Cookie token = page.getResponse().getCookie("XSRF-TOKEN");

        mvc.perform(post("/auth/guest").cookie(token).header("X-XSRF-TOKEN", "not-the-token")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    // --- errors the child must never see as a crash -----------------------------------------------

    @Test
    @DisplayName("Ошибка в сервисе при ответе — 400, не 500")
    void answerErrorIs400() throws Exception {
        // The owner check runs first, so the game must belong to a child of the logged-in parent
        Child child = Child.builder().id(5L).parent(Parent.builder().id(PARENT_ID).build()).build();
        when(gameSessionRepository.findChildIdById(1L)).thenReturn(Optional.of(5L));
        when(childRepository.findById(5L)).thenReturn(Optional.of(child));
        when(gameService.submitAnswer(any())).thenThrow(new RuntimeException("Game session not found: 1"));

        mvc.perform(withCsrf(post("/games/answer")).session(login())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"gameSessionId\":1}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Несуществующий mp3 — 404; id не hex — 404")
    void unknownAudioIs404() throws Exception {
        when(ttsService.audio(anyString())).thenReturn(Optional.empty());

        mvc.perform(get("/audio/abc123.mp3")).andExpect(status().isNotFound());
        mvc.perform(get("/audio/NOT-HEX.mp3")).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Готовый mp3 отдаётся как audio/mpeg с долгим кэшем")
    void audioIsServedAsMpeg() throws Exception {
        when(ttsService.audio("abc123")).thenReturn(Optional.of(new byte[]{1, 2, 3}));

        MvcResult result = mvc.perform(get("/audio/abc123.mp3")).andExpect(status().isOk()).andReturn();
        assertThat(result.getResponse().getContentType()).isEqualTo("audio/mpeg");
        assertThat(result.getResponse().getHeader("Cache-Control")).contains("immutable");
    }

    // --- agreed behaviour that is not there yet ---------------------------------------------------

    @Test
    @Disabled("BUG_001: игровые эндпоинты открыты (auth step 4). Включить вместе с проверкой владельца")
    @DisplayName("BUG_001 Прогресс ребёнка без входа и без гостевой сессии — 401")
    void progressOfAChildNeedsItsParentOrGuestSession() throws Exception {
        mvc.perform(get("/progress/1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/children/1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/children/1/stars")).andExpect(status().isUnauthorized());
    }

    @Test
    @Disabled("BUG_002: POST /animals открыт для всех")
    @DisplayName("BUG_002 Добавить животное в каталог без прав нельзя")
    void anonymousCannotCreateAnimals() throws Exception {
        mvc.perform(withCsrf(post("/animals"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Unicorn\"}"))
                .andExpect(status().is4xxClientError());
        verify(animalRepository, never()).save(any());
    }

    @Test
    @Disabled("BUG_003: несуществующий ребёнок даёт 400 вместо 404")
    @DisplayName("BUG_003 /questions/next для несуществующего ребёнка — 404")
    void nextQuestionForUnknownChildIs404() throws Exception {
        when(childRepository.findById(999L)).thenReturn(Optional.empty());

        mvc.perform(get("/questions/next").param("childId", "999")).andExpect(status().isNotFound());
    }
}
