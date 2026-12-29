// Style-neutral evidence vocabulary. These keys describe observable behavior,
// not a prescribed animation API, implementation, or look.
export const interactionChecks = Object.freeze({
  momentary: Object.freeze(['releaseAndCancelRestore']),
  toggle: Object.freeze(['stableDistinctStates']),
  bounded: Object.freeze(['distinctEndsHoldAndReverse']),
  periodic: Object.freeze(['matchingPhysicalCycleEnds']),
  retained: Object.freeze(['outcomeSurvivesActuatorReturn', 'repeatAndReset']),
  branch: Object.freeze(['independentChoiceFromCommonStart', 'allRoutesTraceable', 'midRunChoicePolicy']),
  'multi-input': Object.freeze(['independentInputs']),
  live: Object.freeze(['liveInputDoesNotResetInFlightWork', 'pauseAndResume']),
});
export const interactionCommonChecks = Object.freeze(['truthfulInputLabels', 'demoUsesLiveTransitions']);
export const knownInteraction = kind => typeof kind === 'string' && Object.hasOwn(interactionChecks, kind);
export const checksFor = kinds => [...interactionCommonChecks, ...kinds.flatMap(kind => interactionChecks[kind])];
