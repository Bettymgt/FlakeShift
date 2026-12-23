import type {
  AgentWorkflowCheckpoint,
  AgentSpec,
} from "@future-agi/omega-core";
import {
  chatCompletionsModel,
  ProviderRegistry,
  ToolRegistry,
  OmegaRuntime,
  AgentWorkflowRunner,
  defineWorkflow,
  inputStep,
  outputStep,
  toolStep,
  agentStep,
} from "@future-agi/omega-core";

const brief =
  " Answer in one sentence under 35 words. Only use observed facts. Preserve all assertions and timeouts. Never skip tests.";

const model = chatCompletionsModel({
  id: "local",
  model: "qwen3.5-4b",
  baseUrl: "http://127.0.0.1:9931/v1",
  retry: false,
});

export function buildGraph(
  tools: ToolRegistry,
  save: (checkpoint: AgentWorkflowCheckpoint, runId: string) => void,
) {
  const investigator: AgentSpec = {
    id: "investigator",
    name: "Investigator",
    instructions:
      "State the observed pass fraction and whether results are mixed. Report an immediate empty string as a value mismatch. Do not infer timeouts." +
      brief,
    model: model.id,
    tools: [],
  };

  const diagnostician: AgentSpec = {
    id: "diagnostician",
    name: "Diagnostician",
    instructions:
      "Compare payment, failing assertion and receipt timestamps. State which came first. Do not infer timeouts." +
      brief,
    model: model.id,
    tools: [],
  };

  const repair: AgentSpec = {
    id: "repair",
    name: "Repair",
    instructions:
      "Request minimal fix strategy using event-based readiness signals from diagnostician analysis." +
      brief,
    model: model.id,
    tools: [],
  };

  const verifier: AgentSpec = {
    id: "verifier",
    name: "Verifier",
    instructions:
      "Assess patch evidence against checks summary and diagnosis to validate correctness." +
      brief,
    model: model.id,
    tools: [],
  };

  const reporter: AgentSpec = {
    id: "reporter",
    name: "Reporter",
    instructions:
      "Choose the single most useful human review step. Respond with exactly one label: REVIEW_PATCH for a verified repair, INSPECT_TRACE for an unresolved race, or CHECK_CONTROL if overcharges escaped. No prose.",
    model: model.id,
    tools: [],
  };

  const { workflow } = defineWorkflow({
    id: "flakeshift",
    name: "FlakeShift",
    steps: [
      inputStep(),
      toolStep("baseline", "baseline"),
      agentStep("investigator", investigator, {
        input: "{{nodes.baseline.content.summary}}",
      }),
      agentStep("diagnostician", diagnostician, {
        input: `Baseline Summary: {{nodes.baseline.content.summary}}\nInvestigator Analysis: {{nodes.investigator.content}}`,
      }),
      agentStep("repair", repair, {
        input: `Diagnosis Summary: {{nodes.diagnostician.content}}\nRepair Strategy Requested via Event-Based Readiness`,
      }),
      toolStep("patch", "patch", {
        arguments: { advice: "{{nodes.repair.content}}" },
      }),
      toolStep("checks", "checks"),
      agentStep("verifier", verifier, {
        input: `Patch Content: {{nodes.patch.content.summary}}\nChecks Summary: {{nodes.checks.content.summary}}`,
      }),
      agentStep("reporter", reporter, {
        input: `Diagnosis: {{nodes.diagnostician.content}}\nVerifier Results: {{nodes.verifier.content}}\nChecks Summary: {{nodes.checks.content.summary}}`,
      }),
      toolStep("publish_local", "report", {
        arguments: { note: "{{nodes.reporter.content}}" },
      }),
      outputStep("final", { inputFrom: "nodes.publish_local.content" }),
    ],
  });

  const runtime = new OmegaRuntime({
    tools,
    providers: new ProviderRegistry().register(model),
  });

  const runner = new AgentWorkflowRunner({
    runtime,
    agents: [investigator, diagnostician, repair, verifier, reporter],
    onEvent: (event) => {
      if (event.kind === "workflow.checkpointed" && event.checkpoint) {
        save(event.checkpoint, event.workflowRunId);
      }
    },
  });

  return { runner, workflow };
}
