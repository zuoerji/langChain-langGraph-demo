import { END, MessagesValue, START, StateGraph, StateSchema } from "@langchain/langgraph"
import { z } from 'zod';
import { summarizeMessages } from "../shared/messages.js";
import { invokeDeepSeekStrctured, invokeDeepSeekText } from "../shared/deepseek-prompt.js";
/**
 * 1. 生成摘要 summarize
 * 2. 风险评估 risk
 * 3. 待办 todo
 * 4. 合并 merge
 * 
*/

const parallelState = new StateSchema({
  messages: MessagesValue,
  brief: z.string().default(""),
  summary: z.string().default(""),
  risks: z.array(z.any()).default([]),
  actionItems: z.array(z.any()).default([]),
  finalReport: z.string().default("")
})

export const parallelBriefAnalysisScenario = {
  id: "parallel-brief-analysis-graph",
  group: "langgraph",
  level: "medium",
  title: "并行分支再汇总",
  subtitle: "同一份业务输入并行生成摘要、风险和待办，最后统一汇总。",
  formDefault: {
    brief:
      "下周上线简历优化功能。前端负责流式展示，后端补充 DeepSeek 调用日志。图片识别模型还未确认，先做可替换接口。张三周三前完成接口，李四周五前完成前端联调。",
  },
  async run(input = {}) {
    const brief = input.brief ?? this.formDefault.brief;

    const perpare = async () => ({
      brief,
      messages: [{role:"user", content: brief}]
    });
    const summarize = async (state) => {
      const { text } = await invokeDeepSeekText({
        input: { brief: state.brief },
        messages: [
          [ "system", "你是项目助理，用一句话总结这段业务进展" ],
          [ "human", "{brief}" ],
        ]
      });
      return { summary: text, messages: [{ role: 'ai', content: `摘要：${text}` }] };
    };

    const risk = async (state) => {
      // 格式化返回 条款 clause | 风险等级 riskLevel | 问题 issue | 建议 suggestion
      const { data } = await invokeDeepSeekStrctured({
        input: { brief: state.brief },
        schema: z.object({
          risks: z.array(
            z.object({
              clause: z.string(),
              riskLevel: z.enum(['low','medium','high']),
              issue: z.string(),
              suggestion: z.string()
            })
          )
        }),
        messages: [
          [ "system", "你是项目风险分析师，只提取输入中明确出现或可直接推出的风险" ],
          [ "human", "业务出书：{brief}\n{formateInstructions}" ],
        ]
      });

      return { risks: data.risks, messages: [{ role: 'ai', content: `风险数量：${data.risks.length}` }] };
    };

    const todo = async (state) => {
      // 返回格式化
      // owner : 责任人 task ： 任务 due ： 日期
      const { data }  = await invokeDeepSeekStrctured({
        input: { brief: state.brief },
        schema: z.object({
          actionItems: z.array(
            z.object({
              owner: z.string(),
              task: z.string(),
              due: z.string(),
            })
          )
        }),
        messages: [
          [ "system", "及时项目经理，提取明确负责人，任务和截止时间。" ],
          [ "human", "业务输入：{brief}\n{formateInstructions}" ]
        ]
      });

      return { 
        actionItems: data.actionItems,
        messages: [{ role: 'ai' ,content: `待办数量: ${data.actionItems.length}` }],
      };
    };

    const merge = async (state) => ({
      finalReport: `汇总：${state.summary}\n风险${state.risks.length} 项， 待办${state.actionItems.length} 项。`,
      messages: [{ role:'ai', content: "三个并行分支已经合并" }]
    });

    // 工作流
    const graph = new StateGraph(parallelState)
      .addNode('perpare', perpare)
      .addNode('summarize', summarize)
      .addNode('risk', risk)
      .addNode('todo', todo)
      .addNode('merge', merge)
      .addEdge(START, 'perpare')
      .addEdge('perpare', 'summarize')
      .addEdge('perpare', 'risk')
      .addEdge('perpare', 'todo')
      .addEdge(['summarize', 'risk', 'todo'], 'merge')
      .addEdge('merge', END)
      .compile();

      const result = await graph.invoke({ messages: [{ role:"user",content: brief }] });

      return {
        scenario: this.id,
        title: this.title,
        result: {
          messages: summarizeMessages(result.messages)
        }
      }
  }
}