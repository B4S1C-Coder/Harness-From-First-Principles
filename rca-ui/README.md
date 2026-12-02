# Faultline RCA workspace

Faultline runs the repository’s synchronous RCA agent behind a local Next.js chat interface. The Next.js server owns the WebSocket endpoint and starts one Python worker on the first question in each browser session. The worker retains conversational context for follow-ups. New chat, refresh, or disconnect ends that session.

From the repository root, configure RCA as described in [the RCA README](../rca/README.md), then run:

```sh
uv sync
uv run python -m rca.prompts
docker compose -f infra/docker-compose.yaml up -d
cd rca-ui
nvm use
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:3000 and submit a question. To generate incident evidence first, open the Commons app on port 8000 and select Popular. Expand a tool call directly in the chat to inspect its arguments and result. The final response renders as Markdown. Indented calls belong to the delegated specialist. Automatic opening evidence retrieval appears alongside model-requested tool calls. Results show the same bounded evidence returned by RCA tools.

For production mode run `pnpm build` and `pnpm start`. The server listens on loopback. Override `PORT` or `RCA_PYTHON` (the root virtual environment’s Python by default) as needed. Browser tabs have independent sessions. Credentials stay in the Python worker environment.
