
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
   
  },
};
