import { z } from 'zod';
import { invokeDeepSeekStrctured } from '../shared/deepseek-prompt.js';

export const supportRewriteScenario = {
  id: "support-rewrite-batch",
  group: "langchain",
  level: "small",
  title: "客服回复改写器",
  subtitle: "批量把客服原回复改写成专业、安抚、简短三种风格。",
  formDefault: {
    replies: ["这个问题不是我们导致的，你自己刷新试试。", "订单还没同步，等着吧。"],
  },
  async run(input = {}) {
    // 1. 准备格式 schema
    /**
     * 1. 客服原回复 original 
     * 2. 专业回复 professional
     * 3. 安抚回复 empathetic
     * 4. 简短回复 concise
    */
    const schema = z.object({
      items: z.array(
        z.object({
          // 原回复
          original: z.string(),
          // 专业回复
          professional: z.string(),
          // 安抚回复
          empathetic: z.string(),
          // 简短回复
          concise: z.string(),
        })
      )
    });
    // 2. 准备提示词 messages
    const messages = [
      [ "system" , "你是客服质检与话术优化专家，保留原意，去掉冒犯表达"],
      [ "human", "客服原回复：\n{replies}\n{formateInstructions}" ]
    ];
    // 3. 调用封装好的函数
    const replies = input.replies ?? this.formDefault.replies;
    const { data } = await invokeDeepSeekStrctured({
      input: { replies },
      schema,
      messages
    });

    return {
      scenario: this.id,
      title: this.title,
      result: { ...data }
    }

  }

}