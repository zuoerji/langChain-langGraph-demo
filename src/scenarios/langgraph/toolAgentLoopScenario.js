import { SystemMessage, tool } from "langchain";
import { z } from 'zod';
import { createDeepSeekChatModel } from "../shared/model.js";
import { END, MessagesValue, START, StateGraph, StateSchema } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { summarizeMessages } from '../shared/messages.js';
/**
 * toolsCondition : 工具条件
 *  toolsCondition, ['tools',END]
 * ToolNode : 工具节点
 * 
 * addNode
 * 
 * tool(函数， 配置)
 *  配置：
 *  1. name
 *  2. description
 *  3. schema
*/
const discountTool = tool(
  ({originalPrice, discount}) => {
    const finalPrice = (Number(originalPrice) * Number(discount) *100 ) / 100;
    return {
      originalPrice,
      discount,
      finalPrice,
      saved: (Number(originalPrice) - finalPrice)
    };
  },
  {
    name: 'calculate_discount',
    description: '计算课程折扣后的到手价和节省金额',
    schema: z.object({
      originalPrice: z.number().describe('原价'),
      discount: z.number().describe("折扣系数，例如 8折就是 0.8")
    })
  }
);

const tools = [discountTool];

const ToolAgentState = new StateSchema({
  messages: MessagesValue
});

export const toolAgentLoopScenario = {
  id: "tool-agent-loop-graph",
  group: "langgraph",
  level: "medium",
  title: "工具调用循环图",
  subtitle: "agent 节点决定是否调用 tool，tools 节点执行后再回到 agent。",
  formDefault: {
    question: "课程原价 1299 元，会员 8 折，到手价是多少？能省多少钱？",
  },
  async run(input = {}) {
    const question = input.question ?? this.formDefault.question;
    const model = createDeepSeekChatModel().bindTools(tools);

    const agent = async (state) => {
      const result = await model.invoke([
        new SystemMessage("你是课程销售助手。需要计算价格时调用 calculate_discount，再用中文回答。 "),
        ...state.messages
      ]);
      return { messages: [result] }
    }

    const graph = new StateGraph(ToolAgentState)
      .addNode('agent', agent)
      .addNode('tools', new ToolNode(tools))
      .addEdge(START, 'agent')
      .addConditionalEdges('agent', toolsCondition, ["tools", END])
      .addEdge('tools', 'agent')
      .compile();

    const result = await graph.invoke({
      messages: [{role: 'user', content: question}],
    });

    return {
      scenario: this.id,
      title: this.title,
      result: {
        messages: summarizeMessages(result.messages)
      }
    }
  }
}