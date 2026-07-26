import { z } from 'zod';
import { invokeDeepSeekStrctured } from '../shared/deepseek-prompt.js';

export const contractRiskScenario = {
  id: "contract-risk-analyzer",
  group: "langchain",
  level: "medium",
  title: "合同条款风险分析",
  subtitle: "输入合同片段，输出风险等级、风险条款和修改建议。",
  formDefault: {
    clause:
      "乙方交付延期时，每延期一日按合同总额的 0.1% 支付违约金。甲方可根据业务需要单方面调整需求范围，乙方应无条件配合，费用另行协商。",
  },
  async run(input = {}) {
    /**
     * 格式化返回数据
     * 1. 风险等级
     *  oerallRisk: low | medium | high
     * 2. 摘要
     *  summary: string
     * 3. 风险条款
     *  risks: [{ clause: string, riskLevel: string, issue: string, suggestion: string }]
    */
    const schema = z.object({
      // 风险等级
      overllRisk: z.enum(["low","medium", "high"]),
      // 摘要
      summary: z.string(),
      // 风险条款
      risks: z.array(
        z.object({
          // 条款
          clause: z.string(),
          // 风险等级
          riskLevel: z.enum(["low","medium", "high"]),
          // 问题
          issue: z.string(),
          // 建议
          suggestion: z.string()
        })
      )
    });
    
    const messages = [
      [ "system", "你是合同风险审阅助手，不要给法律结论，值输出业务风险和修改建议。" ],
      [ "human", "合同片段:\n{clause}\n{formateInstructions}" ]
    ];
    const clause = input.clause ??  this.formDefault.clause;
    const { data } = await invokeDeepSeekStrctured({
      input: { clause },
      schema,
      messages,
    });

    return {
      scenario: this.id,
      title: this.title,
      result: { ...data }
    }
  }

}