import { StructuredOutputParser, StringOutputParser } from "@langchain/core/output_parsers"
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { createDeepSeekChatModel } from "./model.js";
import { createChatModel } from "./model.js";
import { HumanMessage, SystemMessage } from "langchain";
 /**
   * 1. 根据 schema 创建解析器
   * 2. 准备 prompt 需要的变量
   * 3. 创建 prompt 模板
   * 4. 创建大模型
   * 5. 执行 链路 prompt -> model -> parser
   * 6. 返回结果
   * 
   * 确定的参数
   *  1. schema : 数据结构
   *  2. input ： 输入
   *  3. modelOptions ： 模型配置项
   *  4. messages: 提示词
   * 
*/
export const createDeepSeekPrompt = (messages) => {
  return ChatPromptTemplate.fromMessages(messages);
}


export const invokeDeepSeekStrctured = async ({ schema, input = {}, modelOptions = {}, messages}) => {
  // 1. 根据 schema 创建解析器
  const parser = StructuredOutputParser.fromZodSchema(schema);
  // 2.准备 prompt 需要的变量
  const promptInput = {
    ...input,
    formateInstructions: parser.getFormatInstructions(),
  };
  // 3. 创建 prompt 模板
  const prompt = createDeepSeekPrompt(messages);
  // 4. 创建大模型
  const model = createDeepSeekChatModel({...modelOptions});
  // 5. 执行 链路 prompt -> model -> parser
  const data = await prompt.pipe(model).pipe(parser).invoke(promptInput);
  // 返回结果
  return { data }
}
/**
 * 1. 参数： messages | input | modelOptions
 * 2. 步骤： 
 *  1. 拿到 prompt 模版
 *  2. 创建 deepseek 大模型
 *  3. 返回 pipe -> prompt -> model -> parser -> stream
*/
export const streamDeepSeekText = ({messages, input = {}, modelOptions = {}}) => {
  const prompt = createDeepSeekPrompt(messages);
  const model = createDeepSeekChatModel({...modelOptions});
  return prompt.pipe(model).pipe(new StringOutputParser()).stream(input);
}


// 处理图片
// 参数：system | prompt | imageDataUrl | modelOptions
export const invokeImageText = async ({
  system,
  prompt,
  imageDataUrl,
  modelOptions
}) => {
  if (!imageDataUrl?.startsWith("data:image/")) {
    throw new Error("PNG image input must be a data URL")
  }
  // 创建大模型
  const model = createChatModel(modelOptions);
  // 调用大模型 invoke
  const result = await model.invoke([
    new SystemMessage(system),
    new HumanMessage({
      content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: imageDataUrl } }
      ]
    })
  ]);
  return {
    text: typeof result.content === 'string' ? result.content : JSON.stringify(result.concat),
  }
}


// 处理文字
// 参数 messages | input | modelOptions
export const invokeDeepSeekText = async ({messages, input = {}, modelOptions = {}}) => {
  // 步骤： 1. 创建 prompt 模版 2. 创建大模型 3. pipe 调用
  const prompt = createDeepSeekPrompt(messages);
  const model = createDeepSeekChatModel(modelOptions);
  const text = await prompt.pipe(model).pipe(new StringOutputParser()).invoke(input);
  return { text }
}
