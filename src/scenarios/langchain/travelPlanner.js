
import { normalizeTags } from '../shared/scenario-utils.js';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { createDeepSeekChatModel } from '../shared/model.js';
import { JsonOutputParser } from '@langchain/core/output_parsers';

export const travelPlannerScenario = {
  id: "travel-planner-chain",
  group: "langchain",
  level: "small",
  title: "智能旅游推荐",
  subtitle: "输入目的地和旅行偏好，生成可展示的每日行程。",
  formDefault: {
    destination: "杭州",
    days: 3,
    budgetLevel: "medium",
    companions: "情侣",
    interests: ["美食", "城市漫步", "自然风景"],
  },
  async run(input = {}) {
    console.log(input,'==input===')
    // 调用大模型的逻辑
    console.log('travel-planner-chain-run');
    // ChatPromptTemplte: 生成提示词： system | human
    // RunnableSequence : 执行的流程 提示词 -> 大模型 -> 数据返回操作
    // JsonOutputParser: 把结果解析成 json 对象
    const destination = input.destination ?? '杭州';
    const days = Number(input.days ?? 3);
    const interests = normalizeTags(input.interests ?? ['美食','城市漫步'])
    const budgetLevel = input.budgetLevel ?? 'medium';
    const companions = input.companions ?? '朋友';
    // 传给大模型参数
    const payload = {
      destination,
      days,
      budgetLevel,
      companions,
      interests: interests.join("、")
    }
    // 提示词
    const prompt = ChatPromptTemplate.fromMessages([
      [
        "system",
        [
          "你是旅行规划师。请直接生成 JSON，不要 markdown。",
          "字段必须包含 destination、summary、weatherTip、itinerary。",
          "itinerary 是数组，每项包含 day、title、morning、afternoon、evening。",
          "天数必须等于用户输入 days。",
        ].join("\n"),
      ],
      ["human", "目的地：{destination}，天数：{days}，预算：{budgetLevel}，同行：{companions}，偏好：{interests}"],
    ]);

    const chain  = RunnableSequence.from([
      prompt,
      createDeepSeekChatModel({...input,templateture: 0.2}),
      new JsonOutputParser()
    ]);
    console.log(payload,'===payload==')
    const result = await chain.invoke(payload);
    return {
      scenario: this.id,
      title: this.title,
      result
    }
  },
};
