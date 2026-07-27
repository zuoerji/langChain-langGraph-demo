/**
 * 1. 拿到所有的 demo 目录
 * 2. 根据前端传递的 id 去拿到当前的 demo 
 * 3. 去执行 demo 目录配置里面 run 函数
 * 
*/

import { listScenarios, scenarios } from '../scenarios/registry.js';

// 获取所有的 demo
export const getScenariolist = () => {
  return listScenarios();
}

// 根据 id 拿到当前的 demo
export const getScenario = (id) => {
  return scenarios.find(item => item.id === id);
}

// 根据 id 拿到 demo 并且执行 run 函数
export const runScenarioForHttp = async (id, input) => {
  const scenario = getScenario(id);
  if (!scenario) {
    const error = new Error(`没有发现id:${id}`);
    error.statusCode = 404;
    throw error;
  }
  const output = await scenario.run(input);
  return {
    id: scenario.id,
    title: scenario.title,
    input,
    output,
  }
}
// 1. 拿 id 2. 调 当前demo中的 stream 方法
export const streamScenarioForHttp = async (id, input) => {
  const scenario = getScenario(id);
  if (!scenario) {
    const error = new Error(`没有发现id:${id}`);
    error.statusCode = 404;
    throw error;
  }
  return scenario.stream(input)
}

// 设置 sse
export const opneSse = (res) => {
  res.setHeader("Content-Type","text/event-stream;charset=utf-8");
  res.setHeader("Cache-Control","no-Cache,no-transform");
  res.setHeader("Connection","keep-alive");
  res.flushHearders?.();
}
