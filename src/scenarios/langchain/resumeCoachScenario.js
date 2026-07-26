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
  async run(input = {}) {

  }

}