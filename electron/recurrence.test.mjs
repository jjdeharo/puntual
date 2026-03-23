import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createAlarmStore } from "./alarm-store.mjs";
import { advanceAlarm, createStoredRepeat } from "./recurrence.mjs";

test("advanceAlarm reprograms recurring alarms when baseTargetAt is null", () => {
  const now = Date.now();
  const targetAt = now - 1000;
  const repeat = createStoredRepeat({ kind: "daily", endType: "never" }, targetAt);
  const alarm = {
    id: "daily-repeat",
    title: "Daily repeat",
    notes: "",
    targetAt,
    baseTargetAt: null,
    repeat,
    createdAt: now,
    updatedAt: now,
    soundEnabled: true,
    soundSource: null,
    status: "ringing",
    acknowledgedAt: null,
  };

  const next = advanceAlarm(alarm, now);

  assert.equal(next.status, "scheduled");
  assert.equal(next.baseTargetAt, null);
  assert.equal(next.repeat.occurrenceCount, 2);
  assert.ok(next.targetAt > now);
});

test("alarm store preserves null baseTargetAt values", () => {
  const filePath = path.join(os.tmpdir(), `puntual-alarm-store-${process.pid}-${Date.now()}.json`);

  try {
    fs.writeFileSync(
      filePath,
      JSON.stringify({
        alarms: [
          {
            id: "stored-repeat",
            title: "Stored repeat",
            notes: "",
            targetAt: Date.now() + 60_000,
            baseTargetAt: null,
            repeat: { kind: "daily", endType: "never" },
            createdAt: Date.now(),
            updatedAt: Date.now(),
            soundEnabled: true,
            soundSource: null,
            status: "scheduled",
            acknowledgedAt: null,
          },
        ],
        settings: {},
      }),
      "utf8"
    );

    const store = createAlarmStore(filePath);
    const [alarm] = store.getState().alarms;
    assert.equal(alarm.baseTargetAt, null);
  } finally {
    fs.rmSync(filePath, { force: true });
  }
});
