<template>
  <div class="result-stack">
    <a-empty v-if="!output" description="运行场景后会在这里展示结果" />

    <template v-else>
      <a-alert
        :message="output.output?.title || output.title"
        :description="summaryText"
        type="success"
        show-icon
      />

      <a-card v-if="itinerary.length" title="每日行程" size="small">
        <a-timeline>
          <a-timeline-item v-for="item in itinerary" :key="item.day">
            <strong>Day {{ item.day }} · {{ item.title || item.route }}</strong>
            <p v-if="item.morning">上午：{{ item.morning }}</p>
            <p v-if="item.afternoon">下午：{{ item.afternoon }}</p>
            <p v-if="item.evening">晚上：{{ item.evening }}</p>
            <p v-if="item.pace">节奏：{{ item.pace }}</p>
          </a-timeline-item>
        </a-timeline>
      </a-card>

      <a-card v-if="budgetRows.length" title="预算拆分" size="small">
        <a-table :columns="budgetColumns" :data-source="budgetRows" :pagination="false" size="small" row-key="item" />
      </a-card>

      <a-card v-if="analysisRows.length" title="分析结果" size="small">
        <a-table :columns="analysisColumns" :data-source="analysisRows" :pagination="false" size="small" row-key="review" />
      </a-card>

      <a-card v-if="actionRows.length" title="待办事项" size="small">
        <a-table :columns="actionColumns" :data-source="actionRows" :pagination="false" size="small" row-key="task" />
      </a-card>

      <a-card v-if="riskRows.length" title="风险与建议" size="small">
        <a-table :columns="riskColumns" :data-source="riskRows" :pagination="false" size="small" row-key="issue" />
      </a-card>

      <a-card v-if="rewriteRows.length" title="改写结果" size="small">
        <a-table :columns="rewriteColumns" :data-source="rewriteRows" :pagination="false" size="small" row-key="original" />
      </a-card>
      <a-card v-if="simpleFields.length" title="结构化结果" size="small">
        <a-descriptions :column="1" size="small" bordered>
          <a-descriptions-item v-for="item in simpleFields" :key="item.key" :label="item.label">
            {{ item.value }}
          </a-descriptions-item>
        </a-descriptions>
      </a-card>

      <a-card v-if="answerText" title="文本输出" size="small">
        <div class="answer-text">{{ answerText }}</div>
      </a-card>

      <a-card v-if="messages.length" title="消息输出" size="small">
        <a-list :data-source="messages" size="small">
          <template #renderItem="{ item }">
            <a-list-item>
              <a-tag color="blue">{{ item.type }}</a-tag>
              <span>{{ item.text }}</span>
            </a-list-item>
          </template>
        </a-list>
      </a-card>

      <a-card title="原始响应" size="small">
        <pre>{{ prettyOutput }}</pre>
      </a-card>
    </template>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  output: {
    type: Object,
    default: null,
  },
});

const result = computed(() => props.output?.output?.result ?? props.output?.result ?? null);
const steps = computed(() => props.output?.output?.steps ?? []);
const prettyOutput = computed(() => JSON.stringify(props.output, null, 2));

const summaryText = computed(() => {
  const value = result.value;
  if (!value) return "暂无结果";
  if (value.summary) return value.summary;
  if (value.answer) return value.answer;
  if (value.destination) return `${value.destination} 场景执行完成`;
  if (value.total) return `共分析 ${value.total} 条内容`;
  return "场景执行完成";
});

const itinerary = computed(() => result.value?.itinerary ?? result.value?.plan ?? []);
const messages = computed(() => result.value?.messages ?? []);
const budgetRows = computed(() => result.value?.budget?.breakdown ?? result.value?.budget?.budget?.breakdown ?? []);
const analysisRows = computed(() => result.value?.items ?? []);
const actionRows = computed(() => result.value?.actionItems ?? []);
const riskRows = computed(() => result.value?.risks ?? []);
const rewriteRows = computed(() =>
  (result.value?.items ?? []).filter((item) => item.original && (item.professional || item.empathetic || item.concise))
);
const answerText = computed(() => result.value?.answer ?? "");

function formatFieldValue(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

const simpleFields = computed(() => {
  const value = result.value ?? {};
  const labels = {
    summary: "摘要",
    overallRisk: "总体风险",
    approved: "是否通过",
    category: "分类",
    reason: "原因",
    rewrite: "建议改写",
    query: "检索查询",
    docGrade: "资料评估",
    escalation: "升级状态",
    revisions: "修订次数",
    status: "状态",
    provider: "执行路径",
    fallbackUsed: "是否降级",
    attempts: "尝试次数",
    error: "错误信息",
    threadId: "Thread ID",
    interrupted: "是否中断",
    interrupt: "中断内容",
    feedback: "人工意见",
    review: "评审意见",
  };
  return Object.entries(labels)
    .filter(([key]) => value[key] !== undefined && value[key] !== null && value[key] !== "")
    .map(([key, label]) => ({ key, label, value: formatFieldValue(value[key]) }));
});

const budgetColumns = [
  { title: "项目", dataIndex: "item" },
  { title: "金额", dataIndex: "amount" },
];

const analysisColumns = [
  { title: "评论", dataIndex: "review" },
  { title: "情绪", dataIndex: "sentiment" },
  { title: "风险", dataIndex: "riskLevel" },
  { title: "建议", dataIndex: "suggestion" },
];

const actionColumns = [
  { title: "负责人", dataIndex: "owner" },
  { title: "任务", dataIndex: "task" },
  { title: "截止", dataIndex: "due" },
];

const riskColumns = [
  { title: "条款/位置", dataIndex: "clause" },
  { title: "风险", dataIndex: "riskLevel" },
  { title: "问题", dataIndex: "issue" },
  { title: "建议", dataIndex: "suggestion" },
];

const rewriteColumns = [
  { title: "原文", dataIndex: "original" },
  { title: "专业", dataIndex: "professional" },
  { title: "安抚", dataIndex: "empathetic" },
  { title: "简短", dataIndex: "concise" },
];
</script>
