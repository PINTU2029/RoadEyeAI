export function getSignalDecision({ densityLevel, emergencyDetected }) {
  if (emergencyDetected) {
    return {
      activeSignal: "green",
      greenSeconds: 75,
      redSeconds: 15,
      reason: "Emergency vehicle priority",
      emergencyOverride: true,
    };
  }

  if (densityLevel === "HIGH") {
    return {
      activeSignal: "green",
      greenSeconds: 65,
      redSeconds: 35,
      reason: "High density requires longer green",
      emergencyOverride: false,
    };
  }

  if (densityLevel === "MEDIUM") {
    return {
      activeSignal: "green",
      greenSeconds: 45,
      redSeconds: 40,
      reason: "Balanced density cycle",
      emergencyOverride: false,
    };
  }

  return {
    activeSignal: "green",
    greenSeconds: 30,
    redSeconds: 50,
    reason: "Low density optimized for fairness",
    emergencyOverride: false,
  };
}
