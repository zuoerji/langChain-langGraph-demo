<template>
  <a-form layout="vertical" class="scenario-form">
    <a-row :gutter="16">
      <a-col v-for="field in fields" :key="field.key" :xs="24" :md="field.wide ? 24 : 12">
        <a-form-item :label="field.label">
          <a-input-number
            v-if="field.type === 'number'"
            v-model:value="model[field.key]"
            :min="field.min"
            :max="field.max"
            style="width: 100%"
          />
          <a-select
            v-else-if="field.type === 'select'"
            v-model:value="model[field.key]"
            :options="field.options"
          />
          <a-select
            v-else-if="field.type === 'tags'"
            v-model:value="model[field.key]"
            mode="tags"
            :options="field.options"
          />
          <a-switch v-else-if="field.type === 'boolean'" v-model:checked="model[field.key]" />
          <a-textarea
            v-else-if="field.type === 'textarea'"
            v-model:value="model[field.key]"
            :rows="field.rows || 5"
          />
          <a-select
            v-else-if="field.type === 'text-list'"
            v-model:value="model[field.key]"
            mode="tags"
            :token-separators="[',', '，']"
          />
          <input
            v-else-if="field.type === 'image'"
            type="file"
            accept="image/png"
            class="file-input"
            @change="(event) => handleFile(event, field.key)"
          />
          <a-input v-else v-model:value="model[field.key]" />
        </a-form-item>
      </a-col>
    </a-row>
  </a-form>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  scenario: {
    type: Object,
    required: true,
  },
  model: {
    type: Object,
    required: true,
  },
});

const commonCities = ["杭州", "上海", "成都", "北京", "厦门"].map((value) => ({ value, label: value }));
const budgetOptions = [
  { value: "low", label: "经济" },
  { value: "medium", label: "舒适" },
  { value: "high", label: "高预算" },
];
const interestOptions = ["美食", "自然风景", "城市漫步", "博物馆", "亲子", "摄影"].map((value) => ({
  value,
  label: value,
}));

function handleFile(event, key) {
  const file = event.target.files?.[0];
  if (!file) {
    props.model[key] = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    props.model[key] = String(reader.result ?? "");
  };
  reader.readAsDataURL(file);
}

const fieldMaps = {
  "travel-planner-chain": [
    { key: "destination", label: "目的地", type: "select", options: commonCities },
    { key: "days", label: "出行天数", type: "number", min: 1, max: 10 },
    { key: "budgetLevel", label: "预算档位", type: "select", options: budgetOptions },
    { key: "companions", label: "同行人", type: "text" },
    { key: "interests", label: "旅行偏好", type: "tags", options: interestOptions, wide: true },
  ],
  "meeting-minutes-chain": [
    { key: "transcript", label: "会议原文", type: "textarea", rows: 7, wide: true },
  ],
  "contract-risk-analyzer": [
    { key: "clause", label: "合同片段", type: "textarea", rows: 7, wide: true },
  ],
  "support-rewrite-batch": [
    { key: "replies", label: "客服原回复", type: "text-list", wide: true },
  ],
  "order-agent-tool": [
    { key: "message", label: "用户问题", type: "textarea", rows: 4, wide: true },
  ],
  "content-moderation-chain": [
    { key: "content", label: "待审核内容", type: "textarea", rows: 5, wide: true },
  ],
  "resume-coach-stream": [
    { key: "targetRole", label: "目标岗位", type: "text", wide: true },
    { key: "resume", label: "简历内容", type: "textarea", rows: 8, wide: true },
  ],
  "png-summary-vision": [
    { key: "imageDataUrl", label: "PNG 图片", type: "image", wide: true },
    { key: "question", label: "总结要求", type: "textarea", rows: 3, wide: true },
    { key: "provider", label: "模型提供方", type: "text" },
    { key: "model", label: "视觉模型", type: "text" },
  ],
  "review-analyzer": [
    { key: "reviews", label: "评论列表", type: "text-list", wide: true },
  ],
  "course-rag-qa": [
    { key: "question", label: "课程问题", type: "textarea", rows: 4, wide: true },
  ],
  "support-ticket-router": [
    { key: "message", label: "用户问题", type: "textarea", rows: 4, wide: true },
  ],
  "travel-workflow-graph": [
    { key: "destination", label: "目的地", type: "select", options: commonCities },
    { key: "days", label: "出行天数", type: "number", min: 1, max: 10 },
    { key: "people", label: "人数", type: "number", min: 1, max: 10 },
    { key: "budgetLevel", label: "预算档位", type: "select", options: budgetOptions },
    { key: "interests", label: "旅行偏好", type: "tags", options: interestOptions, wide: true },
    { key: "withKids", label: "带孩子", type: "boolean" },
  ],
  "support-escalation-graph": [
    { key: "message", label: "工单内容", type: "textarea", rows: 5, wide: true },
  ],
  "article-review-loop": [
    { key: "topic", label: "文章主题", type: "textarea", rows: 4, wide: true },
  ],
  "multi-agent-spec-graph": [
    { key: "idea", label: "产品想法", type: "textarea", rows: 5, wide: true },
  ],
  "rag-workflow-graph": [
    { key: "question", label: "用户问题", type: "textarea", rows: 4, wide: true },
    { key: "context", label: "检索上下文", type: "textarea", rows: 6, wide: true },
  ],
  "long-task-approval-graph": [
    { key: "task", label: "长任务目标", type: "textarea", rows: 4, wide: true },
    { key: "approved", label: "已确认大纲", type: "boolean" },
  ],
  "parallel-brief-analysis-graph": [
    { key: "brief", label: "业务输入", type: "textarea", rows: 6, wide: true },
  ],
  "tool-agent-loop-graph": [
    { key: "question", label: "用户问题", type: "textarea", rows: 4, wide: true },
  ],
  "subgraph-reuse-graph": [
    { key: "request", label: "用户诉求", type: "textarea", rows: 4, wide: true },
  ],
  "resilient-fallback-graph": [
    { key: "request", label: "处理请求", type: "textarea", rows: 4, wide: true },
    { key: "forceFailure", label: "模拟失败", type: "boolean" },
  ],
  "human-interrupt-approval-graph": [
    { key: "task", label: "长任务目标", type: "textarea", rows: 4, wide: true },
    { key: "threadId", label: "Thread ID", type: "text" },
    { key: "resume", label: "继续执行", type: "boolean" },
    { key: "approved", label: "人工通过", type: "boolean" },
    { key: "feedback", label: "人工意见", type: "textarea", rows: 3, wide: true },
  ],
};

const fields = computed(() => fieldMaps[props.scenario.id] ?? []);
</script>
