// Each assignment is self-contained config: spec, rubric, hint tiers, and
// test cases. Add a new assignment by adding a new entry here (or splitting
// this into one file per assignment under lib/assignments/ as the list grows)
// — nothing else in the app needs to change.

export interface TestCase {
  input: string;
  expected: string;
}

export interface RubricCriterion {
  name: string;
  points: number;
  description: string;
}

export interface Assignment {
  id: string;
  title: string;
  language: "python" | "java";
  spec: string; // the assignment prompt, verbatim, shown to the model
  rubric: RubricCriterion[];
  testCases: TestCase[];
  /** How the student's code should be invoked to produce output for a test case. */
  harness: (studentCode: string, input: string) => string;
  knownTraps: string[];
  hintPolicy: string; // tiered hint rules specific to this assignment's common bugs
}

// Redirects stdin to the test input and captures stdout so we can compare
// the student's program's printed output against the expected translation.
const buildPigLatinHarness = (studentCode: string, input: string): string => `
import sys, io
sys.stdin = io.StringIO(${JSON.stringify(input + "\n")})
_out = io.StringIO()
_real_stdout = sys.stdout
sys.stdout = _out
try:
${studentCode
  .split("\n")
  .map((line) => "    " + line)
  .join("\n")}
finally:
    sys.stdout = _real_stdout
_lines = [l for l in _out.getvalue().strip().split("\\n") if l.strip()]
_lines[-1].strip() if _lines else ""
`;

export const pigLatin: Assignment = {
  id: "pig_latin",
  title: "P1: Pig Latin",
  language: "python",
  spec: `Pig Latin is a language game in which words are altered according to certain rules.
To make the pig Latin form of an English word, the initial consonant sound is transposed to the end of the word, and an "ay" is affixed. Specifically, there are two rules:

- If a word begins with a vowel, append "yay" to the end of the word.
- If a word begins with a consonant, remove all the consonants from the beginning up to the first vowel and append them to the end of the word. Finally, append "ay" to the end of the word. The letter "y" counts as a consonant. If there are no vowels, simply append "ay" to the end of the word.

Examples:
dog => ogday
python => onpythay
scratch => atchscray
is => isyay
apple => appleyay

Write a program that asks the user for an input String \`word\` and then prints the pig latin translation of the word. You can assume that the input is always a lower-case string (no input verification is necessary).

Hints: Use indexing and slicing. You might also want to use a string of vowels and then use the \`in\` operator to check if a letter is a vowel.`,
  rubric: [
    { name: "Vowel-start rule", points: 15, description: 'Words beginning with a vowel get "yay" appended.' },
    { name: "Consonant-cluster rule", points: 25, description: "Leading consonant cluster (any length) moved to the end, then \"ay\" appended." },
    { name: '"y" as a consonant', points: 15, description: "y is treated as a consonant, not a vowel, when finding the split point." },
    { name: "No-vowel edge case", points: 10, description: 'All-consonant words just get "ay" appended, no crash.' },
    { name: "Code design & structure", points: 15, description: "Factored into a function; uses a vowel string + `in` rather than a long if/elif chain; no magic numbers." },
    { name: "Input/output handling", points: 10, description: "Prompts for input, prints a clear translation." },
    { name: "Testing against given examples", points: 10, description: "All 5 example words verified against expected output." },
  ],
  testCases: [
    { input: "dog", expected: "ogday" },
    { input: "python", expected: "onpythay" },
    { input: "scratch", expected: "atchscray" },
    { input: "is", expected: "isyay" },
    { input: "apple", expected: "appleyay" },
    { input: "yellow", expected: "ellowyay" }, // y-as-consonant probe, not in original spec
  ],
  harness: buildPigLatinHarness,
  knownTraps: [
    "Passes single-leading-consonant words (dog) but fails multi-consonant clusters (python, scratch) — only strips one consonant instead of the whole cluster.",
    "Treats 'y' as a vowel, so y-led words get the vowel-start rule instead of the consonant rule.",
    "Crashes (IndexError/ValueError) or loops forever on all-consonant words because the vowel search assumes a vowel always exists.",
  ],
  hintPolicy: `Tiered hints for Pig Latin, escalate only if the student has genuinely tried the previous tier:
1. Clarifying question about a specific failing input vs. their expected output.
2. Restate the relevant rule from the spec in plain language (not the code).
3. Point to a concept (indexing/slicing, the "in" operator) or suggest an untested example like "yellow" — without saying why it matters.
4. Point to the suspicious function/section of their own code and ask them to explain what it does.
Never state the fix. Never write or complete their loop/slice logic.`,
};

export const assignments: Record<string, Assignment> = {
  [pigLatin.id]: pigLatin,
};

export const defaultAssignmentId = pigLatin.id;
