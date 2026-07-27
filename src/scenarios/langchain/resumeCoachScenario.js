import { streamDeepSeekText } from '../shared/deepseek-prompt.js';

export const resumeCoachScenario = {
  id: "resume-coach-stream",
  group: "langchain",
  level: "medium",
  title: "简历修改建议",
  subtitle: "像 DeepSeek 一样逐字输出简历诊断和修改建议。",
  supportsStreaming: true,
  formDefault: {
    targetRole: "Node.js AI 应用工程师",
    resume:
      "3年前端开发经验，做过 Vue 后台系统和活动页。熟悉 JavaScript、Node.js，最近学习 LangChain，做了一个旅游规划 demo。希望找 AI 应用开发岗位。",
  },
  async stream(input = {}) {
    /**
     * invoke: 一次性返回
     * stream：流式，几个字几个字返回
     * 
     * 如果需要设置流式输出
     * 需要改造的地方
     *  1. 加一个 post 请求
     *  2. 加一个 stream 方法
     * */ 
    // 参数：messages | input | modelOptions
    const resume = input.resume ?? this.formDefault.resume;
    const targetRole = input.targetRole ?? this.formDefault.targetRole;
    const messages = [
      [
        "system",
        [
          "你是资深技术招聘顾问，请输出简历修改建议。",
          "结构： 整体判断，问题清单，逐条修改建议，可以直接替换的项目描述。",
          "语气直接，具体，可执行"
        ].join("\n")
      ],
      [ "human", "目标岗位：{targetRole}\n简历内容：\n{resume}" ]
    ];
    return streamDeepSeekText({
      input: { resume, targetRole },
      messages,
    })
  }

}