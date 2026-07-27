import { MessagesValue, START, END, StateGraph, StateSchema } from "@langchain/langgraph"
import { invokeDeepSeekStrctured, invokeDeepSeekText } from "../shared/deepseek-prompt.js";
import { z } from 'zod';
import { lastMessageText, summarizeMessages } from "../shared/messages.js";
/**
 * langChain: 
 *  1. 在调用大模型的时候，可以快速应用
 *  2. 线性链式调用，单项流水线
 * 
 * langGraph：
 *  1. 工作流编排，可以应用复杂的流程
 *  2. 支持循环迭代，可动态改变流程
 * 
 * 案例的流程
 * 1. 用户的问题
 * 2. 分流结果
 *    售前问题 sales
 *    售后问题 afterSales
 *    技术支持 tech
 * 3. 返回结果
 * 
 * 使用到的 api
 * addNode：添加节点
 * addEdge：节点跳转边
 * complie: 编译图
 * 
 * Stateschema:  工作流的状态
*/
// 工单状态
const TicketState = new StateSchema({
  messages: MessagesValue
})


export const ticketRouterScenario = {
  id: "support-ticket-router",
  group: "langgraph",
  level: "small",
  title: "客服工单分流",
  subtitle: "输入用户问题，自动判断售前、售后或技术支持。",
  formDefault: {
    message: "我买的课程视频打不开，提示播放失败。",
  },
  async run(input = {}) {
    const message = input.message ?? this.formDefault.message;
    // 2. 节点函数
    const route = async () => ({ messages:[] })
    const router = async (state) => {
      // 调用大模型去判断，需要指定的输出格式
      const { data } = await invokeDeepSeekStrctured({
        input: { message: lastMessageText(state.messages) },
        schema: z.object({
          route: z.enum(["sales","afterSales","tech"])
        }),
        messages: [
          [
            "system",
            "你是客服分流路由器，课程内容，价格，适合人群属于 sales; 退款，订单，发票，购买属于 afterSales;打不开，报错，失败，登录，bug 属于 tech。"
          ],
          [
            "human", "用户问题：{message}\n{formateInstructions}"
          ]
        ]
      });
      return data.route
    }
    const sales = async (state) => {
      // 调用大模型
      // messages | input | modeOptions
      const { text }  = await invokeDeepSeekText({
        input: { message: lastMessageText(state.messages) },
        messages: [
          [ "system","你是售前客服主管，写一句分流结果和建议回复，开头必须是'分流结果：售前咨询'" ],
          [ "human", "{message}" ]
        ]
      });

      return { messages: [{role:'ai',content: text}] };
    }
    const afterSales = async (state) => {
      const { text } = await invokeDeepSeekText({
        input: { message: lastMessageText(state.messages) },
        messages: [
          [ "system","你是售后客服主管，写一句分流结果和建议回复,开头必须是'分流结果：售后支持'" ],
          [ "human", "{message}" ]
        ]
      });
      return { messages: [{role:'ai',content: text}] };
    }
    const tech = async (state) => {
      const { text } = await invokeDeepSeekText({
        input: { message: lastMessageText(state.messages) },
        messages: [
          [ "system","你是技术支持主管，写一句分流结果和建议回复,开头必须是'分流结果：技术支持'" ],
          [ "human", "{message}" ]
        ]
      });
      return { messages: [{role:'ai',content: text}] };
    }

    // 1. 编排工作流
    // addNode(节点的名字, 节点执行函数)
    const graph = new StateGraph(TicketState)
      .addNode("route", route)
      .addNode("sales", sales)
      .addNode("afterSales", afterSales)
      .addNode("tech", tech)
      .addEdge(START, "route")
      // 根据路由结果，进入不同的节点
      .addConditionalEdges("route", router, ["sales","afterSales","tech"])
      .addEdge("sales", END)
      .addEdge("afterSales", END)
      .addEdge("tech", END)
      .compile();

    // 3. 执行工作流
    const result = await graph.invoke({ messages:[{role:'user', content: message}] });

    return {
      scenario: this.id,
      title: this.title,
      result: {
        messages: summarizeMessages(result.messages)
      }
    }
  }
}