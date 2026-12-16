package com.smartelephant.service;

import com.smartelephant.i18n.AnimalCatalog;
import com.smartelephant.i18n.AnswerChecker;
import com.smartelephant.i18n.QuestionTemplates;
import com.smartelephant.model.dto.AnswerCheckRequest;
import com.smartelephant.model.dto.AnswerRequest;
import com.smartelephant.model.dto.AnswerResponse;
import com.smartelephant.model.entity.Animal;
import com.smartelephant.model.entity.Answer;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.GameSession;
import com.smartelephant.model.enums.AnswerOutcome;
import com.smartelephant.repository.AnimalRepository;
import com.smartelephant.repository.AnswerRepository;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.ChildStickerRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.repository.ProgressRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * One question of the game, as the child lives through it: right away, after "think again",
 * after "let's say it together", silence, and a request the network sent twice.
 * Uses the real AnswerChecker, so "серый" for the elephant is judged by the same rules as in production.
 */
class GameServiceTest {

    private static final AnimalCatalog CATALOG = new AnimalCatalog();
    private static final long SESSION = 10L;
    private static final long CHILD = 1L;
    private static final long ELEPHANT_ID = 5L;
    private static final String QUESTION = "Какого цвета слон?";

    private final GameSessionRepository sessionRepository = mock(GameSessionRepository.class);
    private final AnswerRepository answerRepository = mock(AnswerRepository.class);
    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final AnimalRepository animalRepository = mock(AnimalRepository.class);
    private final ProgressRepository progressRepository = mock(ProgressRepository.class);
    private final ChildStickerRepository stickerRepository = mock(ChildStickerRepository.class);
    private final LLMService llmService =
            new LLMService(new QuestionTemplates(CATALOG), new AnswerChecker(CATALOG));

    private final GameService service = new GameService(sessionRepository, answerRepository, childRepository,
            animalRepository, progressRepository, stickerRepository, llmService);

    private final Child child = Child.builder().id(CHILD).name("Тест").language("ru").build();
    private final Animal elephant = Animal.builder().id(ELEPHANT_ID).name("Elephant").build();
    private GameSession session;

    /** Answers saved during the test, so "already answered correctly" can be looked up like in the database */
    private final List<Answer> saved = new ArrayList<>();

    @BeforeEach
    void setUp() {
        session = GameSession.builder().id(SESSION).child(child).totalQuestions(5).correctAnswers(0).build();
        when(sessionRepository.findById(SESSION)).thenReturn(Optional.of(session));
        when(animalRepository.findById(ELEPHANT_ID)).thenReturn(Optional.of(elephant));
        when(answerRepository.save(any(Answer.class))).thenAnswer(call -> {
            Answer answer = call.getArgument(0);
            saved.add(answer);
            return answer;
        });
        when(answerRepository.existsCorrectAnswer(eq(SESSION), anyString())).thenAnswer(call -> saved.stream()
                .anyMatch(a -> a.getIsCorrect() && a.getQuestionText().equals(call.getArgument(1))));
    }

    private AnswerRequest answer(String text, Integer attempt) {
        return AnswerRequest.builder()
                .gameSessionId(SESSION)
                .questionId("q1")
                .animalId(ELEPHANT_ID)
                .answer(text)
                .questionText(QUESTION)
                .difficulty("EASY")
                .topic("COLOR")
                .language("ru")
                .attempt(attempt)
                .build();
    }

    private Answer lastSaved() {
        assertThat(saved).isNotEmpty();
        return saved.get(saved.size() - 1);
    }

    // --- 3.1 / 3.2 / 3.3 of TEST_PLAN: one question --------------------------------------------

    @Test
    @DisplayName("3.1 Верно с первой попытки: FIRST_TRY, +1 к правильным")
    void correctOnTheFirstTry() {
        AnswerResponse response = service.submitAnswer(answer("серый", 1));

        assertThat(response.getIsCorrect()).isTrue();
        assertThat(lastSaved().getOutcome()).isEqualTo(AnswerOutcome.FIRST_TRY);
        assertThat(lastSaved().getAttempt()).isEqualTo((short) 1);
        assertThat(session.getCorrectAnswers()).isEqualTo(1);
    }

    @Test
    @DisplayName("3.2 Ошибка, потом верно: первая без итога, вторая SECOND_TRY")
    void wrongThenCorrect() {
        AnswerResponse first = service.submitAnswer(answer("розовый", 1));
        assertThat(first.getIsCorrect()).isFalse();
        assertThat(lastSaved().getOutcome()).as("вопрос ещё идёт").isNull();

        AnswerResponse second = service.submitAnswer(answer("серенький", 2));
        assertThat(second.getIsCorrect()).isTrue();
        assertThat(lastSaved().getOutcome()).isEqualTo(AnswerOutcome.SECOND_TRY);
        assertThat(session.getCorrectAnswers()).isEqualTo(1);
    }

    @Test
    @DisplayName("3.3 Две ошибки: TOGETHER, правильных не прибавилось")
    void twoMistakesEndInTogether() {
        service.submitAnswer(answer("розовый", 1));
        service.submitAnswer(answer("синий", 2));

        assertThat(lastSaved().getOutcome()).isEqualTo(AnswerOutcome.TOGETHER);
        assertThat(session.getCorrectAnswers()).isZero();
    }

    @Test
    @DisplayName("Попытка 3, 4, 99 считается второй: больше двух попыток не бывает")
    void attemptsAboveTwoAreTheSecond() {
        service.submitAnswer(answer("синий", 4));

        assertThat(lastSaved().getAttempt()).isEqualTo((short) 2);
        assertThat(lastSaved().getOutcome()).isEqualTo(AnswerOutcome.TOGETHER);
    }

    // --- 3.4 / 3.5 / 3.6: silence and "I don't know" ------------------------------------------

    @Test
    @DisplayName("3.5 Тишина и «скажем вместе»: ответ не проверяется, записан TOGETHER")
    void silenceSaidTogetherIsNotJudged() {
        AnswerRequest request = answer(null, 2);
        request.setOutcome("together");

        AnswerResponse response = service.submitAnswer(request);

        assertThat(response.getIsCorrect()).isFalse();
        assertThat(response.getScore()).isZero();
        assertThat(lastSaved().getOutcome()).isEqualTo(AnswerOutcome.TOGETHER);
        assertThat(lastSaved().getAnswerText()).as("пустой ответ не ломает NOT NULL").isEmpty();
    }

    @Test
    @DisplayName("3.4 Тишина на первой попытке (пустая строка) не падает и не засчитывается")
    void emptyAnswerOnTheFirstTry() {
        AnswerResponse response = service.submitAnswer(answer("", 1));

        assertThat(response.getIsCorrect()).isFalse();
        assertThat(lastSaved().getOutcome()).isNull();
    }

    @Test
    @DisplayName("3.6 «Не знаю» — не засчитывается")
    void iDontKnowIsNotCorrect() {
        assertThat(service.submitAnswer(answer("не знаю", 1)).getIsCorrect()).isFalse();
    }

    // --- F4: the same request sent twice --------------------------------------------------------

    @Test
    @DisplayName("F4 Повтор того же POST (ретрай http-client) не даёт второе «правильно» в счёте")
    void repeatedRequestDoesNotCountTwice() {
        service.submitAnswer(answer("серый", 1));
        service.submitAnswer(answer("серый", 1));

        assertThat(session.getCorrectAnswers()).isEqualTo(1);
    }

    @Test
    @DisplayName("F4 Повтор того же POST сохраняет вторую строку ответа (фиксирует текущее поведение)")
    void repeatedRequestStoresASecondRow() {
        service.submitAnswer(answer("серый", 1));
        service.submitAnswer(answer("серый", 1));

        // Today the server keeps both rows; ProgressStats then takes the last answer with an outcome.
        // When deduplication is added (see TEST_AUTOMATION_PLAN, F4), change this to hasSize(1).
        assertThat(saved).hasSize(2);
    }

    @Test
    @DisplayName("Счёт не выходит за число вопросов: 6 верных ответов на один вопрос — всё равно 1")
    void oneQuestionGivesOneCorrectAnswer() {
        for (int i = 0; i < 6; i++) {
            service.submitAnswer(answer("серый", 1));
        }
        assertThat(session.getCorrectAnswers()).isEqualTo(1);
        assertThat(session.calculateScore()).isLessThanOrEqualTo(java.math.BigDecimal.valueOf(100));
    }

    // --- language and topic coming from the client ----------------------------------------------

    @Test
    @DisplayName("Без language берётся язык профиля ребёнка")
    void missingLanguageFallsBackToTheChildsLanguage() {
        AnswerRequest request = answer("серый", 1);
        request.setLanguage(null);

        assertThat(service.submitAnswer(request).getIsCorrect()).isTrue();
    }

    @Test
    @DisplayName("Неизвестная тема не роняет запрос (старый клиент)")
    void unknownTopicDoesNotFail() {
        AnswerRequest request = answer("серый", 1);
        request.setTopic("WHATEVER");

        service.submitAnswer(request);

        assertThat(lastSaved().getTopic()).isNull();
    }

    @Test
    @DisplayName("Без questionText и difficulty сохраняются безопасные значения")
    void missingEchoFieldsGetDefaults() {
        AnswerRequest request = answer("серый", 1);
        request.setQuestionText(" ");
        request.setDifficulty(null);

        service.submitAnswer(request);

        assertThat(lastSaved().getQuestionText()).contains("q1");
        assertThat(lastSaved().getDifficulty()).isEqualTo("MEDIUM");
    }

    @Test
    @DisplayName("Несуществующая сессия — ошибка, ответ не сохраняется")
    void unknownSessionIsRejected() {
        AnswerRequest request = answer("серый", 1);
        request.setGameSessionId(999L);
        when(sessionRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.submitAnswer(request)).hasMessageContaining("999");
        verify(answerRepository, never()).save(any());
    }

    // --- repeated word on the toddler level (/questions/check) ----------------------------------

    @Test
    @DisplayName("Проверка повтора у малыша ничего не сохраняет и не меняет счёт")
    void checkAnswerSavesNothing() {
        var request = AnswerCheckRequest.builder()
                .animalId(ELEPHANT_ID).topic("NAME").language("ru").answer("это слон").build();

        assertThat(service.checkAnswer(request).getIsCorrect()).isTrue();
        verify(answerRepository, never()).save(any());
        verify(sessionRepository, never()).save(any());
    }

    // --- end of the game ------------------------------------------------------------------------

    @Test
    @DisplayName("Конец игры: процент, прогресс и наклейка за животное")
    void endGameScoresAndGivesStickers() {
        session.setCorrectAnswers(4);
        when(sessionRepository.findCompletedGamesByChildId(CHILD)).thenReturn(List.of(session));
        when(progressRepository.findByChildId(CHILD)).thenReturn(Optional.empty());
        when(childRepository.findById(CHILD)).thenReturn(Optional.of(child));
        when(answerRepository.findAnimalIdsInSession(SESSION)).thenReturn(List.of(ELEPHANT_ID));

        var response = service.endGame(SESSION);

        assertThat(response.getFinalScore()).isEqualByComparingTo("80");
        assertThat(response.getCompletedAt()).isNotNull();
        verify(stickerRepository).addIfAbsent(CHILD, ELEPHANT_ID);
        ArgumentCaptor<com.smartelephant.model.entity.Progress> progress =
                ArgumentCaptor.forClass(com.smartelephant.model.entity.Progress.class);
        verify(progressRepository).save(progress.capture());
        assertThat(progress.getValue().getTotalGames()).isEqualTo(1);
    }

    @Test
    @DisplayName("Игра без вопросов: 0 %, без деления на ноль")
    void emptyGameScoresZero() {
        session.setTotalQuestions(0);
        when(sessionRepository.findCompletedGamesByChildId(CHILD)).thenReturn(List.of(session));
        when(progressRepository.findByChildId(CHILD)).thenReturn(Optional.empty());
        when(childRepository.findById(CHILD)).thenReturn(Optional.of(child));
        when(answerRepository.findAnimalIdsInSession(anyLong())).thenReturn(List.of());

        assertThat(service.endGame(SESSION).getFinalScore()).isEqualByComparingTo("0");
    }
}
