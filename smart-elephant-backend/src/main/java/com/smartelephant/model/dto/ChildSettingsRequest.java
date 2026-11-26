package com.smartelephant.model.dto;

/**
 * PATCH /api/children/{id}/settings - what the child changes on the main screen (not behind ParentGate):
 * the language flags and the ★/★★/★★★ level. Each field is optional; a missing one is kept.
 *
 * @param language    "he", "ru", "uk"
 * @param answerLevel "toddler", "middle", "older"
 */
public record ChildSettingsRequest(String language, String answerLevel) {
}
