"""Scope the RCA researcher's GitHub calls before the MCP transport."""

import re
from collections.abc import Iterable, Iterator
from typing import Any

from harness.exceptions import ToolExecutionError
from harness.tools import BaseTool, ExternalTool


class RepositoryTool(ExternalTool):
    def __init__(self, tool: BaseTool, repository: str) -> None:
        self.tool = tool
        self.repository = repository
        self.name = tool.name
        self.description = tool.description
        self.parameters = tool.parameters
        if self.name == "github__search_issues":
            self.description = "Search issues in the service repository using plain keywords."

    def driver(self, args: dict[str, Any]) -> dict[str, Any]:
        owner, repo = self.repository.split("/")
        args = dict(args)
        search = self.name == "github__search_issues"
        for key, expected in (("owner", owner), ("repo", repo)):
            if search and key not in args:
                continue
            value = args.get(key)
            if not isinstance(value, str) or value.lower() != expected.lower():
                raise ToolExecutionError(f"Allowed GitHub repository: {self.repository}")
            args[key] = expected

        if search:
            # Build a single-repository query. Model-supplied Boolean expressions and
            # additional repository qualifiers could otherwise broaden GitHub search.
            terms = []
            for term in args.get("query", "").split():
                if term.lower() == f"repo:{self.repository.lower()}":
                    continue
                if not re.fullmatch(r"[\w.-]+", term) or term.upper() in {"AND", "OR", "NOT"}:
                    raise ToolExecutionError(
                        f"Use plain search keywords. Allowed GitHub repository: {self.repository}"
                    )
                terms.append(term)
            args["query"] = " ".join([f"repo:{self.repository}", *terms])
        return self.tool.driver(args)


def research_tools(tools: Iterable[BaseTool], repository: str) -> Iterator[BaseTool]:
    for tool in tools:
        if not tool.name.startswith("github__"):
            yield tool
        elif repository and tool.name in {
            "github__get_file_contents",
            "github__issue_read",
            "github__search_issues",
        }:
            yield RepositoryTool(tool, repository)
