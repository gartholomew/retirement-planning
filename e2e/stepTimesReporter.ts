import { writeFileSync } from "node:fs";
import type {
  Reporter,
  TestCase,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";

// Writes every test's time and the time of each of its steps, hooks and fixtures included, as JSON.
export default class StepTimesReporter implements Reporter {
  private readonly tests: unknown[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    this.tests.push({
      file: test.location.file.replace(/.*\//, ""),
      title: test.titlePath().slice(3).join(" › "),
      status: result.status,
      worker: result.workerIndex,
      start: result.startTime.getTime(),
      ms: result.duration,
      steps: result.steps.map(stepTime),
    });
  }

  onEnd() {
    writeFileSync("step-times.json", JSON.stringify(this.tests));
  }
}

const stepTime = (step: TestStep): unknown => ({
  category: step.category,
  title: step.title.slice(0, 120),
  ms: step.duration,
  steps: step.steps.map(stepTime),
});
