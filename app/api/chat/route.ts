import Anthropic from "@anthropic-ai/sdk";
import { assignments, defaultAssignmentId } from "@/lib/assignments";
import { buildSystemPrompt } from "@/lib/systemPrompt";
import { runTests } from "@/lib/pyRunner";

// Pyodide + the Python runtime are heavy; this must run in the Node.js
// serverless runtime (not the Edge runtime), with enough time for cold starts.
export const runtime = "nodejs";
export const maxDuration = 60;

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const RUN_TESTS_TOOL: Anthropic.Tool = {
  name: "run_tests",
  description:
    "Run the student's current code against the assignment's example test cases and get pass/fail results. Use this whenever the student shares or updates their code, before giving any feedback about correctness — never guess whether code works.",
  input_schema: {
    type: "object",
    properties: {
      code: {
        type: "string",
        description: "The complete student code to test, exactly as submitted.",
      },
    },
    required: ["code"],
  },
};

export async function POST(req: Request) {
  try {
    const { messages, assignmentId } = await req.json();

    const assignment = assignments[assignmentId] ?? assignments[defaultAssignmentId];
    const system = buildSystemPrompt(assignment);

    const anthropicMessages: Anthropic.MessageParam[] = messages.map(
      (m: { role: "user" | "assistant"; content: string }) => ({
        role: m.role,
        content: m.content,
      })
    );

    // Agentic loop: let the model call run_tests as many times as it needs
    // (e.g. re-checking after the student pastes an update) before it
    // produces the final text reply for this turn.
    let loopGuard = 0;
    while (loopGuard < 4) {
      loopGuard++;

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        system,
        tools: [RUN_TESTS_TOOL],
        messages: anthropicMessages,
      });

      const toolUseBlocks = response.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
      );

      if (toolUseBlocks.length === 0) {
        const text = response.content
          .filter((b): b is Anthropic.TextBlock => b.type === "text")
          .map((b) => b.text)
          .join("\n");
        return Response.json({ reply: text });
      }

      // Execute each requested tool call, feed results back, and loop again.
      anthropicMessages.push({ role: "assistant", content: response.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const call of toolUseBlocks) {
        if (call.name === "run_tests") {
          const code = (call.input as { code: string }).code;
          const results = await runTests(assignment, code);
          // Only pass/fail + observed/expected output — never raw tracebacks,
          // per the hint policy (a stack trace can reveal the bug directly).
          const summary = results.map((r) => ({
            input: r.input,
            expected: r.expected,
            actual: r.actual,
            passed: r.passed,
            note: r.error,
          }));
          toolResults.push({
            type: "tool_result",
            tool_use_id: call.id,
            content: JSON.stringify(summary),
          });
        }
      }
      anthropicMessages.push({ role: "user", content: toolResults });
    }

    return Response.json(
      { reply: "Something went wrong finishing that check — try asking again." },
      { status: 200 }
    );
  } catch (err: any) {
    console.error(err);
    return Response.json(
      { error: "The assistant hit an error. Please try again." },
      { status: 500 }
    );
  }
}
