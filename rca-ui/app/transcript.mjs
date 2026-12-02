export function updateTranscript(entries, event) {
  switch (event.type) {
    case "user":
    case "answer":
    case "error":
    case "rejected":
      return [...entries, event];
    case "tool_start":
      return [...entries, {...event, status: "running"}];
    case "tool_end":
      return entries.map(entry => entry.type === "tool_start" && entry.id === event.id
        ? {...entry, status: event.success ? "complete" : "failed", result: event.result}
        : entry);
    case "disconnect":
      return entries.map(entry => entry.status === "running" ? {...entry, status: "interrupted"} : entry);
    case "reset":
      return [];
    default:
      return entries;
  }
}
