import { createDeepSeekChatModel } from '../shared/model.js';
import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { summarizeMessages } from '../shared/messages.js';

/**
 * 1. 引入 tool
 * 2. tool(工具执行的函数，工具的配置)
 *      工具执行的函数: 大模型调用工具的时候执行的函数
 *      工具的配置：
 *        1. name: 名称
 *        2. description: 工具的描述
 *        3. schema：入参的校验
*/

const queryOrder = tool(
  ({orderId}) => ({
    orderId,
    status: "运输中",
    carrier: "顺丰",
    eta: "明天 18:00 前",
    lastEvent: "包裹已经到达北京转运中心",
  }),
  {
    name: "query_order",
    description: "通过 id 查询订单",
    schema: z.object({
      orderId: z.string().describe("订单 id"),
    })
  }
)

export const orderAgentScenario = {
  id: "order-agent-tool",
  group: "langchain",
  level: "medium",
  title: "订单查询助手",
  subtitle: "模型根据用户问题决定是否调用订单查询 tool。",
  formDefault: {
    message: "帮我查一下订单 10086 的物流到哪了？",
  },
  async run(input = {}) {
    /**
     * 1. tool 的使用
     * 2. createAgent 的使用
     * 
     * 步骤
     *  1. 拿到 message
     *  2. 创建大模型
     *  3. 在大模型中去 绑定工具
     *  4. 在提示词里面，去调用工具
    */
   const message = input.message ?? this.formDefault.message;
   const { createAgent } = await import('langchain');
   const agent = createAgent({
    model: createDeepSeekChatModel({input}),
    tools: [queryOrder],
    systemPrompt: "你是订单客服助手，用户查询具体订单时调用 query_order, 再用中文简单回复。"
   });

   const result = await agent.invoke({
    messages:[{ role: "user", content: message }]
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