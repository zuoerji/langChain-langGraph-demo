<template>
  <a-config-provider :theme="theme">
    <main class="app-shell">
      <section class="layout-grid">
        <aside class="scenario-sidebar">
          <a-segmented v-model:value="activeGroup" :options="groupOptions" block />
          <a-input-search v-model:value="keyword" placeholder="搜索旅游 / 工单 / RAG" class="search" />
          <div class="scenario-list">
            <button
              v-for="scenario in filteredScenarios"
              :key="scenario.id"
              :class="['scenario-button', { active: selected?.id === scenario.id }]"
              type="button"
              @click="selectScenario(scenario)"
            >
              <span>{{ scenario.group }} · {{ scenario.level }}</span>
              <strong>{{ scenario.title }}</strong>
              <small>{{ scenario.subtitle }}</small>
            </button>
          </div>
        </aside>

        <section class="workbench">
          <a-card v-if="selected" :title="selected.title" :bordered="false">
            <template #extra>
              <a-space wrap>
                <a-tag v-for="api in selected.apis" :key="api" color="blue">{{ api }}</a-tag>
              </a-space>
            </template>
            <p class="scenario-subtitle">{{ selected.subtitle }}</p>
            <ScenarioForm :scenario="selected" :model="formModel" />
            <a-space class="action-row">
              <a-button type="primary" size="large" :loading="running" @click="runCurrentScenario()">
                {{ runButtonText }}
              </a-button>
              <a-button size="large" @click="resetForm">恢复示例</a-button>
            </a-space>
          </a-card>
        </section>

        <section class="result-panel">
          <a-card v-if="showApprovalPanel" class="approval-card" title="人工审核" size="small">
            <a-alert
              message="等待审核"
              :description="approvalQuestion"
              type="warning"
              show-icon
            />
            <a-descriptions :column="1" size="small" bordered>
              <a-descriptions-item label="Thread ID">
                {{ currentResult.threadId }}
              </a-descriptions-item>
              <a-descriptions-item label="待审核大纲">
                <div class="approval-outline">{{ approvalOutline }}</div>
              </a-descriptions-item>
            </a-descriptions>
            <a-textarea
              v-model:value="approvalFeedback"
              :rows="3"
              placeholder="填写审核意见，可选"
            />
            <a-space class="approval-actions" wrap>
              <a-button type="primary" :loading="running" @click="submitApproval(true)">通过</a-button>
              <a-button danger :loading="running" @click="submitApproval(false)">不通过</a-button>
            </a-space>
          </a-card>
          <ScenarioResult :output="latestOutput" />
        </section>
      </section>
    </main>
  </a-config-provider>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { message } from "ant-design-vue";
import ScenarioForm from "./components/ScenarioForm.vue";
import ScenarioResult from "./components/ScenarioResult.vue";
import { fetchScenarios, runScenario, streamScenario } from "./api/scenarios.js";

const scenarios = ref([]);
const selected = ref(null);
const formModel = ref({});
const latestOutput = ref(null);
const running = ref(false);
const keyword = ref("");
const activeGroup = ref("langchain");
const approvalFeedback = ref("");

const humanInterruptScenarioId = "human-interrupt-approval-graph";

const theme = {
  token: {
    colorPrimary: "#176b87",
    borderRadius: 6,
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};

const groupOptions = computed(() => {
  const groups = [...new Set(scenarios.value.map((item) => item.group))];
  return groups.map((value) => ({ label: value, value }));
});

const filteredScenarios = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  return scenarios.value.filter((item) => {
    const inGroup = item.group === activeGroup.value;
    const text = [item.title, item.subtitle, item.id, ...(item.apis || [])].join(" ").toLowerCase();
    return inGroup && (!query || text.includes(query));
  });
});

const currentResult = computed(() => latestOutput.value?.output?.result ?? latestOutput.value?.result ?? {});
const isHumanInterruptScenario = computed(() => selected.value?.id === humanInterruptScenarioId);
const showApprovalPanel = computed(() => isHumanInterruptScenario.value && Boolean(currentResult.value?.interrupted));
const approvalInterrupt = computed(() => currentResult.value?.interrupt ?? {});
const approvalQuestion = computed(() => approvalInterrupt.value?.question ?? "流程已暂停，等待人工审核。");
const approvalOutline = computed(() => approvalInterrupt.value?.outline ?? currentResult.value?.answer ?? "");
const runButtonText = computed(() => (isHumanInterruptScenario.value ? "提交审核" : "运行场景"));

onMounted(async () => {
  await loadScenarios();
});



async function loadScenarios() {
  try {
    scenarios.value = await fetchScenarios();
    selectScenario(scenarios.value[0]);
  } catch (error) {
    message.error(error.message);
  }
}

function selectScenario(scenario) {
  selected.value = scenario;
  resetForm();
  latestOutput.value = null;
  approvalFeedback.value = "";
}

function resetForm() {
  formModel.value = JSON.parse(JSON.stringify(selected.value?.formDefault ?? selected.value?.formSchema ?? {}));
  approvalFeedback.value = "";
}

async function runCurrentScenario(extraPayload = {}) {
  if (!selected.value) return;
  running.value = true;
  try {
    const payload = {
      ...formModel.value,
      ...extraPayload,
    };
    if (selected.value.supportsStreaming) {
      latestOutput.value = {
        id: selected.value.id,
        title: selected.value.title,
        output: {
          title: selected.value.title,
          steps: [
            { key: "stream", title: "流式生成", detail: "DeepSeek 正在逐段返回内容。", status: "process" },
          ],
          result: { answer: "" },
        },
      };
      await streamScenario(selected.value.id, payload, (_chunk, fullText) => {
        latestOutput.value.output.result.answer = fullText;
      });
    } else {
      console.log(payload,'==formModel==')
      latestOutput.value = await runScenario(selected.value.id, payload);
    }
    message.success(`${selected.value.title} 已完成`);
  } catch (error) {
    message.error(error.message);
    latestOutput.value = {
      title: selected.value.title,
      output: {
        steps: [],
        result: { error: error.message },
      },
    };
  } finally {
    running.value = false;
  }
}

async function submitApproval(approved) {
  const feedback = approvalFeedback.value.trim() || (approved ? "审核通过，继续生成完整方案。" : "审核未通过，停止在当前大纲。");
  await runCurrentScenario({
    resume: true,
    approved,
    feedback,
  });
}
</script>
