# Before freeze: test the interaction API, not only the artwork

Keep the style's drawing grammar separate from the stage's input and state model. A renderer can transfer to new mechanisms even when the interaction shell cannot. The aim is not one stage that does everything; it is an honest, verified API for the child skill's promised scope.

Use the intended placements and the **behavior families** in the brief, without giving calibration authors the production holdout objects. For each family in scope, use a small calibration exercise to test the real preview, demo and capture surface before freezing. Choose behaviors, not prescribed visuals:

| `interactionKinds` value | Calibration must demonstrate |
| --- | --- |
| `momentary` | On release or cancel, a temporary action reliably returns to its starting state (`releaseAndCancelRestore`). |
| `toggle` | Both states are distinct and stable when hands are off (`stableDistinctStates`). |
| `bounded` | Two genuinely different endpoints; hold at the stop and reverse over the same path without a forced wrap (`distinctEndsHoldAndReverse`). |
| `periodic` | A full cycle returns to the same physical configuration (`matchingPhysicalCycleEnds`). |
| `retained` | The actuator returns but its outcome persists (`outcomeSurvivesActuatorReturn`); actuate again and test reset (`repeatAndReset`). |
| `branch` | Pick an outcome independently of progress, run from a common start (`independentChoiceFromCommonStart`), follow each route (`allRoutesTraceable`), and exercise the documented response to an input change in flight (`midRunChoicePolicy`). A selector is not a sensor; if the explanation promises a sensor decision, a reader must see that decision cause the branch. |
| `multi-input` | Exercise each independent control with the others held fixed (`independentInputs`). A guided sequence does not demonstrate independent control. |
| `live` | Change inputs while tracking already admitted work (`liveInputDoesNotResetInFlightWork`); test pause/resume (`pauseAndResume`). A trace scrub is not a live system. |

In the contract, set `motion.stageEntry` to the shared stage entry file, and give each playbook one or more `interactionKinds` that describe all its promised behavior. A momentary actuator with a persistent outcome, for example, needs `retained`; don't omit it because the handle also returns. Select the contract and run `node <skill-dir>/scripts/check-release.mjs --snapshot-preflight <child> <stage-entry-file> [<other-shared-files> ...]` before the formal exercises. Include the renderer, shared interaction helpers, preview shell and capture surface; the authoring API is included automatically. Then put an item for every declared playbook in `eval/interaction-preflight.json`. `--freeze` must list the same files, stage entry first, and rejects changes since the snapshot. It also checks the report and freezes its hash. If the calibration calls for a shared change, retain the attempt and start a fresh snapshot in a new draft workspace. Hashes identify the evidence and files supplied; they do not prove which files the browser actually loaded. Example for one bounded playbook (add the other playbook(s) to the same list):

```json
{
  "playbooks": [{
    "playbook": "travel",
    "exercise": "Describe the exercise, actual inputs, and observed outcomes at both ends.",
    "checks": {
      "pointer": true, "keyboard": true, "touch": true, "reducedMotion": true, "offscreen": true,
      "truthfulInputLabels": true, "demoUsesLiveTransitions": true,
      "distinctEndsHoldAndReverse": true
    }
  }]
}
```

Use pointer, actual touch gestures (device emulation is acceptable if disclosed), keyboard, reduced motion and offscreen reentry. `truthfulInputLabels` covers accessible names and readouts: phase is not a part angle unless the values match. `demoUsesLiveTransitions` requires the demo to follow the same state transitions as normal input. Test the demonstration via the same state transitions as normal input. Save images at meaningful checkpoints, including immediately before and after the event. For staged sequences, name both the transition that starts work and the physical change it causes; ask reviewers to explain both without captions.

Repeat the common and kind-specific checks in the browser reports of the calibration and holdout cases that use that playbook. Each declared playbook needs a real calibration case and an unseen holdout. Record each examined behavior as supported, unsupported, or supported only by figure-local controls. Do not silently score a successful custom shell as transfer of a frozen stage. If an exercise fails before freeze, either fix the shared interface or narrow the claimed scope. If it fails after freeze, keep the result as a miss, version the kernel for the next trial and reserve new subjects for that trial. This procedure doesn't package a renderer or a default runtime with the creator.
