import { invokeImageText } from '../shared/deepseek-prompt.js';

export const pngSummaryScenario = {
  id: "png-summary-vision",
  group: "langchain",
  level: "medium",
  title: "PNG 图片概要",
  subtitle: "上传包含文字的 PNG，识别文字并总结图片讲了什么。",
  acceptsImage: true,
  formDefault: {
    imageDataUrl: "",
    question: "请总结这张图片里的文字内容。",
    provider: "qwen",
    model: "qwen3.7-plus",
  },
  async run(input = {}) {
    /**
     * 1. 处理图片
     *  1. 拿到图片
     * 2. 换大模型
     *  1. 拿到大模型配置
     *  2. 提示词
    */
    const question = input.question ?? this.formDefault.question;
    const modelOptions = {
      provider: input.provider ?? this.formDefault.provider,
      model: input.model ?? this.formDefault.model,
    }
    // 图片
    const imageDataUrl = input.imageDataUrl;
    if (!imageDataUrl) {
      throw new Error("请上传 png 图片");
    }
    // 提示词
    const system = "你是图文识别和总结的助手，先识别图片的文字，再总结图片主要的内容。";
    const prompt = `${question}\n请输出：1.识别到的关键信息；2. 一段概要;3. 可能的用途。`;
    const { text } = await invokeImageText({
      system,
      prompt,
      imageDataUrl,
      modelOptions
    });

    return {
      scenario: this.id,
      title: this.title,
      result: {
        message: text
      }
    }
  }
}