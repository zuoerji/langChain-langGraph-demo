export async function fetchScenarios() {
  const response = await fetch("/api/scenarios");
  if (!response.ok) {
    throw new Error(`加载场景失败：HTTP ${response.status}`);
  }
  return response.json();
}

export async function runScenario(id, payload) {
  const response = await fetch(`/api/scenarios/${id}/run`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? `调用失败：HTTP ${response.status}`);
  }
  return data;
}

export async function streamScenario(id, payload, onChunk) {
  const response = await fetch(`/api/scenarios/${id}/stream`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? `调用失败：HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    fullText += chunk;
    onChunk?.(chunk, fullText);
  }
  return fullText;
}
