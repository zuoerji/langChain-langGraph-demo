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
              <a-button type="primary" size="large" :loading="running" @click="runCurrentScenario">
                运行场景
              </a-button>
              <a-button size="large" @click="resetForm">恢复示例</a-button>
            </a-space>
          </a-card>
        </section>

        <section class="result-panel">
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
}

function resetForm() {
  formModel.value = JSON.parse(JSON.stringify(selected.value?.formDefault ?? selected.value?.formSchema ?? {}));
}


async function runCurrentScenario() {
  if (!selected.value) return;
  running.value = true;
  try {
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
      await streamScenario(selected.value.id, formModel.value, (_chunk, fullText) => {
        latestOutput.value.output.result.answer = fullText;
      });
    } else {
      console.log(formModel,'==formModel==')
      latestOutput.value = await runScenario(selected.value.id, formModel.value);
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
</script>
