import { StructuredOutputParser } from "@langchain/core/output_parsers"
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { createDeepSeekChatModel } from "./model.js";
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