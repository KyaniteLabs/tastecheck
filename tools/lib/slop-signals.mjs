#!/usr/bin/env node
/**
 * Loader for the fleet Slop Signals Database snapshot (Constitution §26).
 *
 * The snapshot at skills/deslop-ui/references/slop-signals.json is synced from
 * agent-policy/policy/slop-signals/signals.json by
 * scripts/sync_slop_signals.py. Do not fork or hand-edit the snapshot.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SNAPSHOT_PATH = fileURLToPath(new URL("../../skills/deslop-ui/references/slop-signals.json", import.meta.url));
const SEVERITY_WEIGHT = { critical: 1.8, high: 1.2, medium: 0.8, low: 0.4 };
let cached = null;

export function slopSignalsSnapshotPath() {
  return SNAPSHOT_PATH;
}

export function validateSlopSnapshot(doc) {
  const errors = [];
  if (!doc || typeof doc !== "object") return ["snapshot must be an object"];
  if (doc.kind !== "slop-signals-snapshot") errors.push("kind must be slop-signals-snapshot");
  if (!Array.isArray(doc.signals)) return errors.concat("signals must be an array");
  const seen = new Set();
  for (const signal of doc.signals) {
    if (!signal || typeof signal !== "object") { errors.push("signal must be an object"); continue; }
    for (const key of ["id", "name", "category", "severity", "tell", "replace_with"]) {
      if (!signal[key]) errors.push("signal " + (signal.id || "?") + " missing " + key);
    }
    if (seen.has(signal.id)) errors.push("duplicate signal id " + signal.id);
    seen.add(signal.id);
    const patterns = signal.detection?.patterns;
    if (signal.detection?.type === "lexical") {
      if (!Array.isArray(patterns) || patterns.length === 0) errors.push("signal " + signal.id + " has no lexical patterns");
      for (const pattern of patterns || []) {
        try { new RegExp(pattern, "gi"); } catch (error) { errors.push("signal " + signal.id + " invalid regex: " + error.message); }
      }
    }
  }
  return errors;
}

export function loadSlopSignals({ fresh = false } = {}) {
  if (cached && !fresh) return cached;
  const doc = JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8"));
  const errors = validateSlopSnapshot(doc);
  if (errors.length) throw new Error("invalid slop signals snapshot: " + errors.join("; "));
  cached = doc;
  return doc;
}

/**
 * Compile lexical DB signals into anti-slop evaluator patterns. Existing
 * evaluator patterns win on identical regex sources so legacy scores are not
 * double-counted; DB-only signals extend the detector.
 */
export function compileDbSlopPatterns(existingPatterns = []) {
  const doc = loadSlopSignals();
  const existingSources = new Set((existingPatterns || []).map((pattern) => pattern.regex?.source));
  const compiled = [];
  for (const signal of doc.signals) {
    if (signal.detection?.type !== "lexical") continue;
    const weight = SEVERITY_WEIGHT[signal.severity] ?? 0.5;
    for (const source of signal.detection.patterns || []) {
      if (existingSources.has(source)) continue;
      existingSources.add(source);
      try {
        compiled.push({
          id: "db_" + signal.id.replace(/[^a-z0-9]+/g, "_"),
          regex: new RegExp(source, "gi"),
          weight,
          label: signal.name + " (" + signal.severity + ")",
          signal_id: signal.id,
          source: "slop-signals-db",
        });
      } catch {
        // validateSlopSnapshot already reports invalid patterns; keep the evaluator fail-open.
      }
    }
  }
  return compiled;
}

export function dbSignalsForApplies(appliesTo) {
  const doc = loadSlopSignals();
  return doc.signals.filter((signal) => (signal.applies_to || []).includes(appliesTo));
}
