import { travelPlannerScenario } from "./langchain/travelPlanner.js";
import { meetingMinutesScenario } from "./langchain/meetingMinutesScenario.js";
import { contractRiskScenario } from "./langchain/contractRiskScenario.js";
import { supportRewriteScenario } from "./langchain/supportRewriteScenario.js";
import { orderAgentScenario } from "./langchain/orderAgentScenario.js";
import { resumeCoachScenario } from "./langchain/resumeCoachScenario.js";
import { pngSummaryScenario } from "./langchain/pngSummaryScenario.js";

import { ticketRouterScenario } from "./langgraph/ticketRouterScenario.js";
import { ragWorkflowScenario } from "./langgraph/ragWorkflowScenario.js";
import { parallelBriefAnalysisScenario } from "./langgraph/parallelBriefAnalysisScenario.js";
import { toolAgentLoopScenario } from "./langgraph/toolAgentLoopScenario.js";
import { subgraphReuseScenario } from "./langgraph/subgraphReuseScenario.js";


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
  parallelBriefAnalysisScenario,
  toolAgentLoopScenario,
  subgraphReuseScenario,
];

export function listScenarios() {
  return scenarios.map(({ run, ...metadata }) => metadata);
}
