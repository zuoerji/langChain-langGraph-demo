
/**
 * langChain: 不同大模型，形成统一调用
 * 大模型： deepseek | qwen | openai
 * 当前这个项目会用到不同大模型，封装大模型的函数
 * 
 * 1.获取模型配置
 *    1. 模型： deepseek | qwen | openai
 *    2. key
 *    3. baseURL
 *    4. model
 * 
 * 2. 获取大模型函数
*/

import { ChatOpenAI } from "@langchain/openai";

// 拿到模型的配置
export const getModelConfig = (input = {}) => {
  const provider = input.provider ?? process.env.MODEL_PROVIDER ?? 'deepseek';
  const normalizedProvider = String(provider).toLowerCase();

  if (normalizedProvider === 'deepseek') {
    return {
      provider: 'deepseek',
      model: input.model ?? process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash',
      apiKey: input.apiKey ?? process.env.DEEPSEEK_API_KEY,
      baseURL: input.baseURL ?? process.env.DEEPSEEK_BASE_URL,
    }
  }

  if (normalizedProvider === 'qwen') {
    return {
      provider: 'qwen',
      model: input.model ?? process.env.QWEN_MODEL ?? 'qwen3.7-plus',
      apiKey: input.apiKey ?? process.env.QWEN_API_KEY,
      baseURL: input.baseURL ?? process.env.QWEN_BASE_URL,
    }
  }

  if (normalizedProvider === 'openai') {
    return {
      provider: 'openai',
      model: input.model ?? process.env.OPENAI_MODEL ?? 'gpt-5.5',
      apiKey: input.apiKey ?? process.env.OPENAI_API_KEY,
      baseURL: input.baseURL ?? process.env.OPENAI_BASE_URL,
    }
  }

  return {
    provider: 'deepseek',
    model: input.model ?? process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash',
    apiKey: input.apiKey ?? process.env.DEEPSEEK_API_KEY,
    baseURL: input.baseURL ?? process.env.DEEPSEEK_BASE_URL,
  }
}

// 创建大模型，使用不同大模型，传递不同参数
export const createChatModel = (options = {}) => {
  // 获取配置
  const config = getModelConfig(options);
  if (!config.apiKey) {
    throw new Error("没有配置 apiKey")
  }

  return new ChatOpenAI({
    model: config.model,
    apiKey: config.apiKey,
    configuration: config.baseURL ? { baseURL: config.baseURL } : undefined,
    // 0-1  靠近 0 确定性强 | 保守  靠近 1 创造性|发散
    temperature: options.temperature ?? 0,
  })
}

// deepseek 大模型函数
export const createDeepSeekChatModel = (options = {}) => {
  return createChatModel({
    ...options,
    provider: 'deepseek'
  })
}
