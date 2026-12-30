#!/usr/bin/env node
import assert from "node:assert/strict";
import { compileDbSlopPatterns, dbSignalsForApplies, loadSlopSignals, validateSlopSnapshot } from "../lib/slop-signals.mjs";
import { evaluateAntiSlop } from "../evals/evaluators/anti-slop.mjs";

const doc = loadSlopSignals();
assert.equal(doc.kind, "slop-signals-snapshot");
assert.equal(doc.consumer, "tastecheck");
assert.equal(doc.signal_count, doc.signals.length);
assert.deepEqual(validateSlopSnapshot(doc), []);
assert.ok(doc.signals.length >= 40, "UI/language snapshot must be substantial");
for (const category of ["language", "ui"]) {
  assert.ok(doc.signals.some((signal) => signal.category === category), "missing category " + category);
}
assert.ok(dbSignalsForApplies("ui").length >= 20, "UI-applicable signal filter too small");

const patterns = compileDbSlopPatterns([]);
assert.ok(patterns.length >= 6, "expected lexical DB patterns");
assert.ok(patterns.every((pattern) => pattern.id.startsWith("db_") && pattern.regex instanceof RegExp));

const slop = evaluateAntiSlop({
  skill: "deslop-ui",
  raw_output: "In today's fast-paced world, delve into our tapestry and unlock the realm of seamless experiences.",
});
assert.equal(slop.pass, false);
assert.ok(slop.findings.some((finding) => String(finding.pattern_id).startsWith("db_")), "DB lexical signal must fire");

const clean = evaluateAntiSlop({
  skill: "deslop-ui",
  raw_output: "Heading uses a 28px serif; the single primary button sits left-aligned with a verified 3:1 border.",
});
assert.equal(clean.pass, true, JSON.stringify(clean));

console.log("slop-signals db tests: 7 passed (" + doc.signals.length + " signals, " + patterns.length + " lexical patterns)");
