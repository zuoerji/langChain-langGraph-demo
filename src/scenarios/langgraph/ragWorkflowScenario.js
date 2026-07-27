
/**
 * 先改写，再评估，最后回答或者澄清
 * 1. 改写 rewite
 * 2. 评估 grade -> enough | weak
 * 3. 回答 answer | 澄清 clarify
 * 
*/

import { END, MessagesValue, START, StateGraph, StateSchema } from "@langchain/langgraph"
import { invokeDeepSeekText, invokeDeepSeekStrctured } from "../shared/deepseek-prompt.js";
import { z } from 'zod';
import { summarizeMessages } from "../shared/messages.js";



const RagSate = new StateSchema({
  messages: MessagesValue,
  query: z.string().default(""),
  doGrade: z.enum(['enough', 'weak']).default('weak'),
  answer: z.string().default('')
});


export const ragWorkflowScenario = {
  id: "rag-workflow-graph",
  group: "langgraph",
  level: "large",
  title: "RAG 问答工作流",
  subtitle: "改写问题、评估资料是否足够，再回答或要求澄清。",
  formDefault: {
    question: "LangGraph 为什么适合人审流程？",
    context:
      "LangGraph 通过 StateGraph 管理节点和状态，支持条件边、循环、checkpoint 和 human-in-the-loop。适合需要暂停、恢复、审核和长任务的 agent 工作流。",
  },
  async run(input = {}) {
    const question = input.question ?? this.formDefault.question;
    const context = input.content ??  this.formDefault.context;
    const rewrite = async () => {
      const { text }  = await invokeDeepSeekText({
        input: { question },
        messages: [
          [ "system","你是 RAG query rewrite 节点，把用户问题改成成适合检索的短查询" ],
          [ "human", "{question}" ],
        ],
      });
      return { query: text.trim(), messages: [{role:"ai",content:`改写查询：${text.trim()}`}] };
    };
    const grade = async (state) => {
      // 返回数据格式化
      const { data } = await invokeDeepSeekStrctured({
        input: { query: state.query, context },
        schema: z.object({
          grade: z.enum(['enough', 'weak']),
          reason: z.string(),
        }),
        messages: [
          [ "system","你是 RAG 文档评估节点，判断上下文是否足够回答查询" ],
          [ "human", "查询：{query}\n 上下文：{context}\n{formateInstructions}" ]
        ]
      });
      return {
        doGrade: data.grade,
        messages: [{role:'ai', content:`资料评估：${data.grade};${data.reason}`}],
      }
    };
    const answer = async (state) => {
      const { text } = await invokeDeepSeekText({
        input: {question, context, query: state.query },
        messages: [
          [ "system", "你是 RAG 回答节点，只基于上下文回答，并指出依据" ],
          [ "human", "原问题：{question}\n检索查询：{query}\n上下文：{context}" ]
        ],
      });
      return { answer: text, messages: [{role:'ai', content: text}] }
    };
    const clarify = async () => ({
      answer: "资料不足，建议补充具体业务流程，现有的资料或案例后再回答。",
      messages: [{role:'ai', content: "资料不足，建议先澄清问题"}]
    });
    const route = (state) => (state.doGrade === 'enough' ? 'respond': 'clarify');
    // 1. 写工作流
    // 先重写 rewrite，再评估 grade , 最后回答 answer 澄清 clarify
    const graph = new StateGraph(RagSate)
      .addNode("rewrite", rewrite)
      .addNode('grade', grade)
      .addNode('respond', answer)
      .addNode('clarify', clarify)
      .addEdge(START, 'rewrite')
      .addEdge('rewrite', 'grade')
      .addConditionalEdges('grade', route, ["respond", "clarify"])
      .addEdge('respond', END)
      .addEdge('clarify', END)
      .compile();

    const result = await graph.invoke({messages: [{role:'user', content: question}]});

    return {
      scenario: this.id,
      title: this.title,
      result: {
        messages: summarizeMessages(result.messages)
      }
    }
  }

}