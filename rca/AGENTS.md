# RCA package contracts

Run the CLI with `python -m rca` and register missing prompt families with `python -m rca.prompts`. Registration preserves existing versions. Load settings through `RCAConfig.from_env()`.

`build_master(master_client, log_client, research_client, logger, mcp_tools, source, prompts, config)` returns a session-scoped SCMTT agent. `run_turn(agent, question)` returns its final text. Each log delegation builds a private InvestigationAgent over a finite LogSource snapshot. Specialist handoffs retain bounded findings in memory. All agent contexts use the shared 8,000-token budget.

Bind research tools through `research_tools`. With an empty `service_source`, skip GitHub discovery and expose Context7. With a configured source, guard repository reads before MCP dispatch and scope issue searches to that repository. Append the source and optional path hint only to the master and research system messages at runtime. The path is a navigation hint within the repository.

The CLI and local UI worker share the session factory in `rca.__main__`. `python -m rca.ui_worker` reads newline-delimited JSON questions from stdin and emits tool starts, tool ends, answers and errors on stdout. Tracing is session-local and keeps tool payloads out of the master history.
