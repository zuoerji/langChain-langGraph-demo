
export function messageText(message) {
  if (message == null) return "";
  if (typeof message === "string") return message;
  if (typeof message.text === "string") return message.text;
  if (typeof message.content === "string") return message.content;
  if (Array.isArray(message.content)) {
    return message.content
      .map((block) => {
        if (typeof block === "string") return block;
        if (typeof block?.text === "string") return block.text;
        return JSON.stringify(block);
      })
      .join("");
  }
  return JSON.stringify(message);
}

export function summarizeMessages(messages = []) {
  return messages.map((message, index) => ({
    index,
    type: message.type ?? message.role ?? "unknown",
    text: messageText(message),
    toolCalls: message.tool_calls ?? message.toolCalls ?? [],
  }));
}


export const lastMessageText = (messages = []) => {
  return messageText(messages.at(-1));
}