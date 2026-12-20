import { describe, expect, it } from "vitest";

import {
  OWN_QUESTIONS_MAX,
  SUGGESTED_QUESTIONS,
  addOwn,
  emptyQuestions,
  parseQuestions,
  questionsText,
  removeOwn,
  togglePicked
} from "@/lib/doctor-questions";

describe("questions for the doctor", () => {
  it("reads back only known suggestions, in list order, and clean questions of the person's own", () => {
    expect(parseQuestions(null)).toEqual(emptyQuestions());
    expect(parseQuestions("nope")).toEqual(emptyQuestions());
    const raw = JSON.stringify({ picked: ["doctorQ.q3", "made.up", "doctorQ.q1"], own: ["  Can I   drive? ", 7, ""] });
    expect(parseQuestions(raw)).toEqual({ picked: ["doctorQ.q1", "doctorQ.q3"], own: ["Can I drive?"] });
  });

  it("ticks and unticks a suggestion", () => {
    let q = togglePicked(emptyQuestions(), "doctorQ.q5");
    q = togglePicked(q, "doctorQ.q2");
    expect(q.picked).toEqual(["doctorQ.q2", "doctorQ.q5"]);
    expect(togglePicked(q, "doctorQ.q2").picked).toEqual(["doctorQ.q5"]);
  });

  it("adds their own questions without blanks or repeats, up to the limit, and removes one", () => {
    let q = addOwn(emptyQuestions(), "What about sleep?");
    q = addOwn(q, "what about SLEEP?");
    q = addOwn(q, "   ");
    expect(q.own).toEqual(["What about sleep?"]);
    for (let i = 0; i < OWN_QUESTIONS_MAX + 2; i++) q = addOwn(q, `Question ${i}`);
    expect(q.own).toHaveLength(OWN_QUESTIONS_MAX);
    expect(removeOwn(q, 0).own[0]).toBe("Question 0");
  });

  it("turns the list into numbered lines to copy", () => {
    const q = addOwn(togglePicked(emptyQuestions(), SUGGESTED_QUESTIONS[0]), "Can I still work?");
    expect(questionsText(q, (key) => `[${key}]`)).toBe("1. [doctorQ.q1]\n2. Can I still work?");
    expect(questionsText(emptyQuestions(), (key) => key)).toBe("");
  });
});
