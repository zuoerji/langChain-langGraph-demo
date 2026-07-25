import { travelPlannerScenario } from "./langchain/travelPlanner.js";

export const scenarios = [
  travelPlannerScenario,
];

export function listScenarios() {
  return scenarios.map(({ run, ...metadata }) => metadata);
}
