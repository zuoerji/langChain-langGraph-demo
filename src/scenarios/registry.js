import { travelPlannerScenario } from "./langchain/travelPlanner.js";
import { meetingMinutesScenario } from "./langchain/meetingMinutesScenario.js";
import { contractRiskScenario } from "./langchain/contractRiskScenario.js";
import { supportRewriteScenario } from "./langchain/supportRewriteScenario.js";
import { orderAgentScenario } from "./langchain/orderAgentScenario.js";
import { resumeCoachScenario } from "./langchain/resumeCoachScenario.js";
import { pngSummaryScenario } from "./langchain/pngSummaryScenario.js";

import { ticketRouterScenario } from "./langgraph/ticketRouterScenario.js";
import { ragWorkflowScenario } from "./langgraph/ragWorkflowScenario.js";

export const scenarios = [
  travelPlannerScenario,
  meetingMinutesScenario,
  contractRiskScenario,
  supportRewriteScenario,
  orderAgentScenario,
  resumeCoachScenario,
  pngSummaryScenario,
  ticketRouterScenario,
  ragWorkflowScenario,
];

export function listScenarios() {
  return scenarios.map(({ run, ...metadata }) => metadata);
}
