import { END, MessagesValue, START, StateGraph, StateSchema } from "@langchain/langgraph"
import { invokeDeepSeekStrctured, invokeDeepSeekText } from "../shared/deepseek-prompt.js";
import { z } from 'zod';
import { summarizeMessages } from '../shared/messages.js';
/**
 * 1. 草稿节点
 * 2. 检查节点
 * 3. 优化节点
 * 4. 发布节点
 * 
 * 1. 草稿节点
 * 2. graph 检查节点 | 优化节点
 * 3. 发布节点
*/

const SubgraohSate = new StateSchema({
  messages: MessagesValue,
  request: z.string().default(""),
  draft: z.string().default(""),
  reviewNote: z.string().default(""),
  approved: z.boolean().default(false),
  finalText: z.string().default("")
});

const check = async (state) => {
  const { data } = await invokeDeepSeekStrctured({
    input: { draft: state.draft },
    schema: z.object({
      approved: z.boolean(),
      note: z.string(),
    }),
    messages: [
      [ "system", "你是客服质检员，判断回复是否清楚，礼貌，可执行。" ],
      [ "human", "待质检回复：{draft}\n{formateInstructions}" ]
    ],
  });
  return {
    approved: data.approved,
    reviewNote: data.note,
    messages: [{ role: 'ai', content: `质检：${data.approved ? '通过' : '需要优化'}; ${data.note}` }]
  }
};

const polish = async (state) => {
  const { text } = await invokeDeepSeekText({
    input: { draft: state.draft, note: state.reviewNote },
    messages: [
      [ "system", "你是客服主管，根据质检意见优化回复，保持简短" ],
      [ "human", "原回复：{draft}\n质检意见：{note}" ]
    ]
  });
  return {
    draft: text,
    approved: true,
    messages: [{ role: 'ai', content: `优化后：${text}` }]
  }
}

const qualityGate = new StateGraph(SubgraohSate)
  .addNode('check',check)
  .addNode('polish', polish)
  .addEdge(START, 'check')
  .addConditionalEdges('check', (state) => (state.approved ? END : "polish"),['polish', END])
  .addEdge('polish', END)
  .compile()

export const subgraphReuseScenario = {
  id: "subgraph-reuse-graph",
  group: "langgraph",
  level: "medium",
  title: "子图复用",
  subtitle: "父图生成回复，把质检和优化封装成可复用子图。",
  formDefault: {
    request: "用户说购买课程后找不到回放入口，希望客服给出处理建议。",
  },
  async run(input = {}) {

    const request = input.request ?? this.formDefault.request;

    const draft = async () => {
      const { text } = await invokeDeepSeekText({
        input: { request },
        messages: [
          [ "system", "你是一线客服。针对用户问题写一段简短的回复" ],
          [ "human", "{request}" ]
        ]
      });
      return {
        request,
        draft: text,
        messages: [{ role: 'ai', content: `初稿：${text}` }]
      }
    };

    const publish = async (state) => ({
      finalText: state.draft,
      messages: [{ role: 'ai', content: `最终回复：${state.draft}` }]
    })

    const parentGraph = new StateGraph(SubgraohSate)
      .addNode('drafte', draft)
      .addNode('qualityGate', qualityGate)
      .addNode('publish', publish)
      .addEdge(START, 'drafte')
      .addEdge('drafte', 'qualityGate')
      .addEdge('qualityGate', 'publish')
      .addEdge('publish', END)
      .compile();

    const result = await parentGraph.invoke({
      messages: [{role: "user", content: request}],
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