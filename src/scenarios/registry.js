import { travelPlannerScenario } from "./langchain/travelPlanner.js";
import { meetingMinutesScenario } from "./langchain/meetingMinutesScenario.js";
import { contractRiskScenario } from "./langchain/contractRiskScenario.js";
import { supportRewriteScenario } from "./langchain/supportRewriteScenario.js";
import { orderAgentScenario } from "./langchain/orderAgentScenario.js";

export const scenarios = [
  travelPlannerScenario,
  meetingMinutesScenario,
  contractRiskScenario,
  supportRewriteScenario,
  orderAgentScenario,
];

export function listScenarios() {
  return scenarios.map(({ run, ...metadata }) => metadata);
}
