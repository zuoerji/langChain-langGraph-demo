import { END, interrupt, MemorySaver, Command, MessagesValue, START, StateGraph, StateSchema, task } from "@langchain/langgraph"
import { z } from 'zod';
import { summarizeMessages } from '../shared/messages.js';
import { invokeDeepSeekText } from "../shared/deepseek-prompt.js";
/**
 * 1. 中断 interrup 
 * 2. 开启 Command
 * 3. 存储 MemorySaver
 * 
 * 流程：
 *  1. draft 初稿
 *  2. approval 确认审核是否通过
 *  3. complete 通过
 *  4. stop 不通过
 * 
*/

const checkpointer = new MemorySaver();

const ApprovalState = new StateSchema({
  // 执行工作流保存到信息
  messages: MessagesValue,
  // 用户输入的原始任务
  task: z.string().default(''),
  // 第一步生成的大纲
  outline: z.string().default(''),
  // 人工审核是否通过
  approved: z.boolean().default(false),
  // 人工审核意见
  feedback: z.string().default(''),
  // 最终结果
  finalPlan: z.string().default('')
});

const draftOutline = async (state) => {
  // 请求大模型 去生成简要大纲
  const { text } = await invokeDeepSeekText({
    input: { task: state.task },
    messages: [
      [ "system", "你是课程方案顾问，先生成一个简要的大纲，不要展开细节" ],
      [ "human", "{task}" ]
    ],
  });
  return {
    outline: text,
    messages: [{ role: 'ai', content: `大纲:${text}` }]
  }
};
const approvalNode = (state) => {
  // 停止，等待审批
  const decision = interrupt({
    question: "请确认是否给予这个大纲继续生成完整的方案。",
    outline: state.outline
  });
  return {
    approved: decision.approved,
    feedback: decision.feedback ?? '',
    messages: [{ role: 'ai', content: decision?.approved ? "人工确认：通过，继续生成完整方案" : "人工确认： 未通过，流程停止" }]
  }
};

const complete = async (state) => {
  // 通过审核
  const { text } = await invokeDeepSeekText({
    input: {
      task: state.task,
      outline: state.outline,
      feedback: state.feedback || "无补充意见",
    },
    messages: [
      [ "system", "你是课程方案顾问，基于已确认大纲生成完整的方案，包含模块，产出交付" ],
      [ "human", "任务：${task}\n大纲：${outline}\n人工意见：${feedback}" ]
    ]
  });
  return {
    finalPlan: text,
    messages: [{ role: 'ai', content: text }]
  }
};

const routeAfterApproval = (state) => (state.approved ? 'complete' : 'stop');
const stop = (state) => ({
  finalPlan: state.outline,
  messages: [{ role: 'ai', content: "流程已经停止在人工确认点" }]
})
/**
 * 1. draftOutline : 生成简要大纲
 * 2. approval : 确认是否通过 interrupt 停止
 * 3. complete： 通过完成
 * 4. stop: 不通过
*/
const graph = new StateGraph(ApprovalState)
  .addNode('draftOutline', draftOutline)
  .addNode('approval', approvalNode)
  .addNode('complete', complete)
  .addNode('stop', stop)
  .addEdge(START, 'draftOutline')
  .addEdge('draftOutline', 'approval')
  .addConditionalEdges('approval', routeAfterApproval, ['complete','stop'])
  .addEdge('complete', END)
  .addEdge('stop', END)
  .compile( { checkpointer })


export const humanInterruptApprovalScenario = {
  id: "human-interrupt-approval-graph",
  group: "langgraph",
  level: "large",
  title: "真实人工确认中断",
  subtitle: "interrupt + checkpoint 暂停流程，再用同一个 threadId resume。",
  formDefault: {
    task: "生成一份 node + express 课程表",
    threadId: "course-plan-approval-1",
    resume: false,
    approved: true,
    feedback: "继续生成，重点突出实战项目。",
  },
  async run(input = {}) {

    const task = input.task ?? this.formDefault.task;
    const threadId = String(input.threadId || this.formDefault.threadId).trim();
    const config = { configurable: { thread_id: threadId } };
    const graphInput = input.resume
      ? new Command({
        resume: {
          approved: input.approved,
          feedback: input.feedback ?? ''
        }
      })
      : {
        task,
        messages: [{ role:'user', content: task }]
      };

    const result = await graph.invoke(graphInput, config);
    const interruptPayload = result.__interrupt__?.[0]?.value;  
    return {
      scenario: this.id,
      title: this.title,
      result: {
        interrupted: Boolean(interruptPayload),
        interrupt: interruptPayload,
        approved: result.approved,
        feedback: result.feedback,
        messages: summarizeMessages(result.messages),
      }
    }
    
  }

}