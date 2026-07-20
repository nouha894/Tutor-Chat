import type { Assignment, TestCase } from "./assignments";

// Lazily-initialized, reused across invocations within the same warm
// serverless instance to avoid re-loading the Pyodide runtime every request.
let pyodidePromise: Promise<any> | null = null;

async function getPyodide() {
  if (!pyodidePromise) {
    const { loadPyodide } = await import("pyodide");
    pyodidePromise = loadPyodide();
  }
  return pyodidePromise;
}

export interface TestResult {
  input: string;
  expected: string;
  actual: string | null;
  passed: boolean;
  error: string | null;
}

const TIMEOUT_MS = 5000;

/**
 * Runs the student's code against every test case for the assignment in an
 * isolated Pyodide interpreter. Returns structured pass/fail results only —
 * callers should not forward raw stack traces to the student, since a
 * traceback can reveal exactly where and why the bug happens.
 */
export async function runTests(
  assignment: Assignment,
  studentCode: string
): Promise<TestResult[]> {
  const pyodide = await getPyodide();
  const results: TestResult[] = [];

  for (const tc of assignment.testCases) {
    results.push(await runOne(pyodide, assignment, studentCode, tc));
  }

  return results;
}

async function runOne(
  pyodide: any,
  assignment: Assignment,
  studentCode: string,
  tc: TestCase
): Promise<TestResult> {
  const harnessSrc = assignment.harness(studentCode, tc.input);

  const withTimeout = <T,>(p: Promise<T>) =>
    Promise.race<T>([
      p,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error("Timed out")), TIMEOUT_MS)
      ),
    ]);

  try {
    // Fresh globals per run so student code from one test can't leak into the next.
    const namespace = pyodide.globals.get("dict")();
    const result = await withTimeout(
      pyodide.runPythonAsync(harnessSrc, { globals: namespace })
    );
    const actual = (result ?? "").toString().trim();
    namespace.destroy();
    return {
      input: tc.input,
      expected: tc.expected,
      actual,
      passed: actual === tc.expected,
      error: null,
    };
  } catch (err: any) {
    const message =
      err?.message === "Timed out"
        ? "The program did not finish in time (possible infinite loop)."
        : "The program raised an error on this input.";
    return {
      input: tc.input,
      expected: tc.expected,
      actual: null,
      passed: false,
      error: message,
    };
  }
}
