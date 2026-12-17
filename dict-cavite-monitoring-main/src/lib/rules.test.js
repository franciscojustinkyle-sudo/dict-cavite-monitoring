import assert from "node:assert/strict";
import test from "node:test";
import { addDays } from "./format.js";
import { buildAlerts, orderAlertsByCreatedAt } from "./rules.js";

const project = (overrides = {}) => ({
  id: "test-project",
  name: "Test Project",
  status: "Ongoing",
  progress: 50,
  budget: 1000,
  spent: 100,
  start: addDays(-30),
  end: addDays(60),
  ...overrides,
});

test("flags low progress with a deadline within seven days as critical", () => {
  const alerts = buildAlerts([project({ end: addDays(5), progress: 30 })]);

  assert.ok(
    alerts.some(
      (alert) =>
        alert.severity === "critical" && alert.title === "Deadline at risk",
    ),
  );
});

test("warns when ongoing progress is at least twenty points behind schedule", () => {
  const alerts = buildAlerts([
    project({ start: addDays(-60), end: addDays(60), progress: 20 }),
  ]);

  assert.ok(
    alerts.some(
      (alert) =>
        alert.severity === "warning" &&
        alert.title === "Project behind schedule",
    ),
  );
});

test("keeps schedule lag critical when the gap is at least forty points", () => {
  const alerts = buildAlerts([
    project({ start: addDays(-60), end: addDays(60), progress: 5 }),
  ]);

  assert.ok(
    alerts.some(
      (alert) =>
        alert.severity === "critical" &&
        alert.title === "Project significantly behind schedule",
    ),
  );
});

test("flags completed projects that have exceeded their budget", () => {
  const alerts = buildAlerts([
    project({ status: "Completed", budget: 100, spent: 110 }),
  ]);

  assert.ok(
    alerts.some(
      (alert) => alert.severity === "critical" && alert.title === "Over budget",
    ),
  );
});

test("ignores malformed deadline dates", () => {
  const alerts = buildAlerts([
    project({ start: "not-a-date", end: "2026-02-31" }),
  ]);

  assert.equal(alerts.length, 0);
});

test("orders newly created alerts above older alerts regardless of severity", () => {
  const alerts = [
    { id: "old-critical", severity: "critical" },
    { id: "new-warning", severity: "warning" },
  ];

  const ordered = orderAlertsByCreatedAt(alerts, {
    "old-critical": 100,
    "new-warning": 200,
  });

  assert.deepEqual(
    ordered.map((alert) => alert.id),
    ["new-warning", "old-critical"],
  );
  assert.equal(ordered[0].createdAt, 200);
});

test("assigns a received timestamp to alerts without a saved date", () => {
  const [alert] = orderAlertsByCreatedAt([{ id: "new-alert" }], {});

  assert.ok(Number.isFinite(alert.createdAt));
  assert.ok(alert.createdAt > 0);
});
