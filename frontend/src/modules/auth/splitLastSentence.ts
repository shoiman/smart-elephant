/**
 * Splits a message at its last sentence: "This email is taken. Log in?" -> ["This email is taken. ", "Log in?"].
 * The designer's "email taken" text ends with a question that is a link; the same cut works in he, ru and uk.
 * A message of one sentence comes back as ["", whole text].
 */
export function splitLastSentence(text: string): readonly [string, string] {
  const cut = text.lastIndexOf(". ");
  return cut < 0 ? ["", text] : [text.slice(0, cut + 2), text.slice(cut + 2)];
}
