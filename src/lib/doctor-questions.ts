/**
 * Questions to take to a doctor's appointment, for the person and for a family member or friend going with them.
 * A short list of suggested questions to tick, plus a few of their own, kept in this browser only and never sent
 * anywhere. The suggested questions only ask: they never answer a medical question themselves (firm rule 1).
 */
export const SUGGESTED_QUESTIONS = [
  "doctorQ.q1",
  "doctorQ.q2",
  "doctorQ.q3",
  "doctorQ.q4",
  "doctorQ.q5",
  "doctorQ.q6",
  "doctorQ.q7",
  "doctorQ.q8"
] as const;
export type SuggestedQuestion = (typeof SUGGESTED_QUESTIONS)[number];

export const OWN_QUESTIONS_MAX = 5;
export const OWN_QUESTION_MAX_LENGTH = 160;

export type DoctorQuestions = { picked: SuggestedQuestion[]; own: string[] };

export const emptyQuestions = (): DoctorQuestions => ({ picked: [], own: [] });

const key = (userId: string) => `recoverly:doctor-questions:${userId}`;

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, OWN_QUESTION_MAX_LENGTH) : "";
}

/** Reads stored questions, keeping only known suggestions (in list order) and well-formed own questions. */
export function parseQuestions(raw: string | null): DoctorQuestions {
  if (!raw) return emptyQuestions();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return emptyQuestions();
    const { picked, own } = value as Record<string, unknown>;
    const pickedSet = new Set(Array.isArray(picked) ? picked : []);
    const ownList = (Array.isArray(own) ? own : []).map(clean).filter(Boolean).slice(0, OWN_QUESTIONS_MAX);
    return { picked: SUGGESTED_QUESTIONS.filter((q) => pickedSet.has(q)), own: ownList };
  } catch {
    return emptyQuestions();
  }
}

export function togglePicked(questions: DoctorQuestions, question: SuggestedQuestion): DoctorQuestions {
  const set = new Set(questions.picked);
  if (set.has(question)) set.delete(question);
  else set.add(question);
  return { ...questions, picked: SUGGESTED_QUESTIONS.filter((q) => set.has(q)) };
}

/** Adds one of their own questions. Blank text, a repeat or a full list changes nothing. */
export function addOwn(questions: DoctorQuestions, text: string): DoctorQuestions {
  const q = clean(text);
  if (!q || questions.own.length >= OWN_QUESTIONS_MAX || questions.own.some((o) => o.toLowerCase() === q.toLowerCase())) {
    return { ...questions };
  }
  return { ...questions, own: [...questions.own, q] };
}

export function removeOwn(questions: DoctorQuestions, index: number): DoctorQuestions {
  return { ...questions, own: questions.own.filter((_, i) => i !== index) };
}

/** The questions as plain numbered lines, ready to copy into a phone's notes or a message. */
export function questionsText(questions: DoctorQuestions, translate: (key: string) => string): string {
  const lines = [...questions.picked.map((q) => translate(q)), ...questions.own];
  return lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
}

export function loadQuestions(userId: string): DoctorQuestions {
  try {
    return parseQuestions(window.localStorage.getItem(key(userId)));
  } catch {
    return emptyQuestions();
  }
}

export function saveQuestions(userId: string, questions: DoctorQuestions): boolean {
  try {
    if (!questions.picked.length && !questions.own.length) window.localStorage.removeItem(key(userId));
    else window.localStorage.setItem(key(userId), JSON.stringify(questions));
    return true;
  } catch {
    return false;
  }
}

export function clearQuestions(userId: string): void {
  try {
    window.localStorage.removeItem(key(userId));
  } catch {
    // Storage blocked: nothing was kept.
  }
}

/** The withdrawal signs card: what means call the emergency number now, and what means speak to a doctor today. */
export const STOPPING_URGENT = ["stopping.urgent1", "stopping.urgent2", "stopping.urgent3", "stopping.urgent4"] as const;
export const STOPPING_DOCTOR = ["stopping.doctor1", "stopping.doctor2", "stopping.doctor3"] as const;
export const STOPPING_HELP = ["stopping.help1", "stopping.help2", "stopping.help3"] as const;
