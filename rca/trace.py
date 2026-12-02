"""Session-local tool events, independent of model conversation history."""

import json
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from typing import Any
from uuid import uuid4

from harness.tools import BaseTool, ExternalTool

type EventSink = Callable[[dict[str, Any]], None]
sink: ContextVar[EventSink | None] = ContextVar("rca_event_sink", default=None)
parent: ContextVar[str | None] = ContextVar("rca_parent_call", default=None)
agent_name: ContextVar[str] = ContextVar("rca_agent_name", default="Coordinator")


@contextmanager
def tracing(emit: EventSink) -> Iterator[None]:
    token = sink.set(emit)
    try:
        yield
    finally:
        sink.reset(token)


@dataclass
class ToolResult:
    value: Any = None
    success: bool = False


@contextmanager
def call(name: str, arguments: Any) -> Iterator[ToolResult]:
    result = ToolResult()
    emit = sink.get()
    if emit is None:
        yield result
        return
    key = uuid4().hex
    emit(
        {
            "type": "tool_start",
            "id": key,
            "parent": parent.get(),
            "agent": agent_name.get(),
            "name": name,
            "arguments": arguments,
        }
    )
    token = parent.set(key)
    try:
        yield result
    finally:
        parent.reset(token)
        emit({"type": "tool_end", "id": key, "success": result.success, "result": result.value})


class OpeningTool(ExternalTool):
    """Observe automatic retrieval before the investigator's first model request."""

    def __init__(self, tool: BaseTool) -> None:
        self.tool = tool
        self.name, self.description, self.parameters = tool.name, tool.description, tool.parameters

    def instance_definition(self) -> dict[str, Any]:
        return self.tool.definition()

    def driver(self, args: dict[str, Any]) -> dict[str, Any]:
        if not opening.get():
            return self.tool.driver(args)
        with call(self.name, args) as result:
            data = self.tool.driver(args)
            result.value, result.success = data, "error" not in data
            return data


opening: ContextVar[bool] = ContextVar("rca_opening", default=False)


def decode(value: str) -> Any:
    try:
        return json.loads(value)
    except ValueError:
        return value
