# LangChain + LangGraph Node 课程工程

> Repository: `ai-langChain-langGrph-code`

这是一套面向 Node.js 的 LangChain 与 LangGraph 场景课程。后端使用 Express，前端是独立 Vue3 + Vite + ant-design-vue 项目。每个 demo 都对应一个业务场景，用户在页面填写参数并查看结果，课程再回到代码讲解背后的 LangChain / LangGraph API。

## 快速开始

```bash
npm install
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY；PNG 图片概要需要 QWEN_API_KEY
npm run demo:list
npm run demo -- lc-02-prompt-parser '{"topic":"LangGraph","style":"面向后端工程师"}'
npm run demo:all
```

启动后端 Express：

```bash
npm run start:server
```

启动前端 Vue3：

```bash
npm run web:dev
```

打开页面：

```text
http://localhost:5173
```

后端 API 调用示例：

```bash
curl http://localhost:3000/demos
curl -X POST http://localhost:3000/demos/lg-03-conditional-router/run \
  -H 'content-type: application/json' \
  -d '{"text":"什么时候应该选择 LangGraph？"}'

curl -X POST http://localhost:3000/api/scenarios/travel-workflow-graph/run \
  -H 'content-type: application/json' \
  -d '{"destination":"杭州","days":3,"people":2,"budgetLevel":"medium","interests":["美食","自然风景"]}'
```

## 项目结构

```text
docs/course-design.md        详细课程大纲、课时安排、API 对照、作业设计
web/                         Vue3 + Vite + ant-design-vue 前端项目
src/cli/run-demo.js          命令行运行入口
src/demos/                   LangChain、LangGraph、对比 demo
src/scenarios/               面向前端页面的业务场景 demo
src/server/express.js        Express API 服务
src/server/koa.js            Koa API 服务
tests/smoke.test.js          demo 冒烟测试
```

## 场景 Demo

这些 demo 会显示在 Vue 前端页面里：

- `travel-planner-chain`: 智能旅游推荐，覆盖 `ChatPromptTemplate`、`RunnableSequence`、`JsonOutputParser`。
- `meeting-minutes-chain`: 会议纪要生成器，覆盖 `ChatPromptTemplate`、结构化输出。
- `contract-risk-analyzer`: 合同条款风险分析，覆盖 Zod schema、`StructuredOutputParser`。
- `support-rewrite-batch`: 客服回复改写器，覆盖批量改写和多风格输出。
- `order-agent-tool`: 订单查询助手，覆盖 `createAgent`、`tool`、Zod schema。
- `content-moderation-chain`: 内容审核器，覆盖结构化审核和改写建议。
- `resume-coach-stream`: 简历修改建议，覆盖 `model.stream` 流式输出。
- `png-summary-vision`: PNG 图片概要，覆盖多模态 image message。
- `review-analyzer`: 商品评论分析，覆盖 `StructuredOutputParser`、Zod schema、`batch`。
- `course-rag-qa`: 课程知识库问答，覆盖 `Document`、retriever pattern、`RunnableSequence`。
- `support-ticket-router`: 客服工单分流，覆盖 `StateGraph`、`addConditionalEdges`。
- `travel-workflow-graph`: AI 旅行规划工作流，覆盖 `StateGraph`、`ReducedValue`、条件边和自动修订。
- `support-escalation-graph`: 客服工单升级流程，覆盖多节点路由。
- `article-review-loop`: 文章生成-审核-修订-发布，覆盖循环边和 reducer。
- `multi-agent-spec-graph`: 多 Agent 协作，覆盖共享 state。
- `rag-workflow-graph`: RAG 问答工作流，覆盖 query rewrite、grade docs 和 fallback。
- `long-task-approval-graph`: 长任务进度工作流，覆盖 human-in-the-loop 思路。

旧 CLI demo 仍保留，方便讲基础 API：

- `lc-*`: LangChain 基础 API、Prompt、Runnable、Tool、Agent、RAG 思路。
- `lg-*`: LangGraph 的 StateGraph、状态、reducer、条件边、checkpoint memory。
- `compare-*`: 用同一个业务任务对比 LangChain 线性组合和 LangGraph 状态编排。

当前 demo 默认直接调用 DeepSeek。运行 CLI、Express 或前端场景前，需要在 `.env` 里配置 `DEEPSEEK_API_KEY`；没有 key 时测试会跳过真实模型执行。

`png-summary-vision` 默认使用 Qwen 的 OpenAI-compatible 接口处理图片输入，需要配置：

```bash
QWEN_API_KEY=你的_qwen_key
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_MODEL=qwen3.7-plus
```

## 接入 DeepSeek

复制环境变量文件：

```bash
cp .env.example .env
```

设置：

```bash
MODEL_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的_deepseek_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
```

真实调用示例：

```bash
npm run demo -- lc-05-agent-optional '{"provider":"deepseek","city":"上海"}'
```

DeepSeek 官方当前推荐模型名包括 `deepseek-v4-flash` 和 `deepseek-v4-pro`；旧的 `deepseek-chat`、`deepseek-reasoner` 官方已标注弃用时间。

## 官方文档参考

- [LangChain JS overview](https://docs.langchain.com/oss/javascript/langchain/overview)
- [LangChain JS quickstart](https://docs.langchain.com/oss/javascript/langchain/quickstart)
- [LangChain JS models](https://docs.langchain.com/oss/javascript/langchain/models)
- [LangChain JS tools](https://docs.langchain.com/oss/javascript/langchain/tools)
- [LangGraph JS overview](https://docs.langchain.com/oss/javascript/langgraph/overview)
- [LangGraph JS quickstart](https://docs.langchain.com/oss/javascript/langgraph/quickstart)
