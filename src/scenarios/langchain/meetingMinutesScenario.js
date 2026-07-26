
import { z } from 'zod';
import { invokeDeepSeekStrctured } from '../shared/deepseek-prompt.js';
export const meetingMinutesScenario = {
  id: "meeting-minutes-chain",
  group: "langchain",
  level: "small",
  title: "会议纪要生成器",
  subtitle: "输入会议原文，生成摘要、决策和待办事项。",
  formDefault: {
    transcript:
      "产品会：下周上线简历优化功能，前端负责流式展示，后端补充 DeepSeek 调用日志。风险是图片识别模型还未确认，先做可替换接口。张三周三前完成接口，李四周五前完成前端联调。",
  },
  async run(input = {}) {
    // input = { transcipt }
    /**
     * 定义返回的格式化
     * 1. 待办事项
     *  actionItems:[{ owner: string, task: string, due: string }]
     * 2. 决定
     *  decisions:[string,string]
     * 3. 风险
     *  risks: [{ issue: string }]
     * 4. 摘要
     *  summary: string
    */
    const schema = z.object({
      // 摘要
      summary: z.string(),
      // 决策
      decisions: z.array(z.string()),
      // 待办事项
      actionItems: z.array(
        z.object({
          // 负责人
          owner: z.string(),
          // 任务
          task: z.string(),
          // 截止日期
          due: z.string()
        })
      ),
      // 风险
      risks: z.array(
        z.object({
          issue: z.string()
        })
      )
    });
    // 格式 formateInstructions
    const messages = [
      ['system','你是会议纪要助手，提取事实，不补充会议里没有的信息'],
      ['human','会议原文:\n{transcript}\n{formateInstructions}']
    ]
    /**
     * 1. 根据 schema 创建解析器
     * 2. 准备 prompt 需要的变量
     * 3. 创建 prompt 模板
     * 4. 创建大模型
     * 5. 执行 链路 prompt -> model -> parser
     * 6. 返回结果
    */
  //  { schema, input = {}, modelOptions = {}, messages}
   const transcript = input.transcipt ?? this.formDefault.transcript;
   const { data } = await invokeDeepSeekStrctured({
      input: { transcript },
      schema,
      messages,
      modelOptions: {
        temperature: 0.2
      }
    })
    return { 
      scenario: this.id,
      title: this.title,
      result: { ...data }
     }
  }
}