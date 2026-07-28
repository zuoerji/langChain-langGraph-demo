import { Command, END, MessagesValue, NodeError, START, StateGraph, StateSchema } from "@langchain/langgraph";
import { request } from "express";
import { z } from 'zod';
import { fa } from "zod/locales";
import { invokeDeepSeekText } from "../shared/deepseek-prompt.js";
import { summarizeMessages } from "../shared/messages.js";

const FallbackState = new StateSchema({
  messages: MessagesValue,
  // 用户请求的问题
  request: z.string().default(''),
  // 回答
  answer: z.string().default(''),
  // 节点
  provider: z.string().default('primary'),
  // 是否调用 callback
  fallbackUsed: z.boolean().default(false),
  // 错误信息
  error: z.string().default(''),
  // 尝试次数
  attempts: z.number().default(0)
});


export const resilientFallbackScenario = {
  id: "resilient-fallback-graph",
  group: "langgraph",
  level: "medium",
  title: "失败重试与降级",
  subtitle: "主节点失败后先重试，仍失败则通过 errorHandler 跳到 fallback。",
  formDefault: {
    request: "给客户写一句课程回放暂时不可用的安抚回复。",
    // 是否强制失败，用于测试
    forceFailure: true,
  },
  async run(input = {}) {

    const request = input.request ?? this.formDefault.request;
    const forceFailure = input.forceFailure ?? this.formDefault.forceFailure;
    let attempts = 0;
  
    const primary = async () => {
      attempts += 1;
      if (forceFailure) {
        throw new Error(`模拟住模型失败，第${attempts}次`);
      }
      const { text } = await invokeDeepSeekText({
        input: { request },
        messages: [
          [ "system", "你是客服主管，写一句简短可信的中文回复" ],
          [ "human", "{request}" ]
        ]
      });
      return {
        request,
        answer: text,
        attempts,
        provider: 'primary',
        messages: [{ role: 'ai', content: `主节点成功:${text}` }]
      }
    }

    const handlePrimaryError = (state, nodeError) => {
      return new Command({
        update: {
          request,
          attempts,
          provider: "fallback",
          fallbackUsed: true,
          error: nodeError.error.message,
          messages: [{ role: 'ai', content: `主节点失败，进入降级分支：${nodeError.error.message}` }]
        },
        goto: 'fallback'
      })
    };

    const fallback = async (state) => ({
      answer: `降级回复：抱歉给您带来的不便，我们已经记录并优先处理`,
      provider: 'fallback',
      fallbackUsed: true,
      messages: [{ role: 'ai',content: `fallback 已经接管：${state.error}` }]
    })

    // 工作流编排
    // 重试策略： 1.最大尝试次数 2. 间隔 10ms 3. 是否抖动 false | true 4. 最终失败 走哪个节点
    const graph = new StateGraph(FallbackState)
      .addNode('primary', primary, {
        retryPolicy: { maxAttempts: 2, initialInterval: 10, jitter: false },
        errorHandler: handlePrimaryError,
        ends: ['fallback']
      })
      .addNode('fallback', fallback)
      .addEdge(START, 'primary')
      .addEdge('primary', END)
      .addEdge('fallback', END)
      .compile();

      const result = await graph.invoke({
        request,
        messages: [{ role: "user", content: request }]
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