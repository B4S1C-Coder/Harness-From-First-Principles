import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
import {WebSocket, WebSocketServer} from "ws";

const root = fileURLToPath(new URL("../", import.meta.url));

function worker() {
  return spawn(process.env.RCA_PYTHON || root + ".venv/bin/python", ["-u", "-m", "rca.ui_worker"],
    {cwd: root, stdio: ["pipe", "pipe", "inherit"]});
}

export function bindChat(server, otherUpgrade, startWorker = worker) {
  const hub = new WebSocketServer({noServer: true, maxPayload: 32768});
  server.on("upgrade", (req, socket, head) => {
    if (req.url !== "/api/chat") return otherUpgrade(req, socket, head);
    const host = req.headers.host;
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || req.headers.origin !== "http://" + host) {
      socket.destroy();
      return;
    }
    hub.handleUpgrade(req, socket, head, ws => hub.emit("connection", ws));
  });
  hub.on("connection", ws => {
    let child;
    let busy = false;
    const send = event => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event));
    };
    ws.on("error", () => ws.terminate());
    ws.on("close", () => child?.kill());
    ws.on("message", raw => {
      let question;
      try { question = JSON.parse(raw).question?.trim(); } catch { /* invalid message */ }
      if (busy || typeof question !== "string" || !question || question.length > 6000) {
        send({type:"rejected", text:busy ? "A turn is already running." : "Enter 1–6000 characters."});
        return;
      }
      busy = true;
      if (!child) {
        child = startWorker();
        child.stdin.on("error", () => {}); // Process close reports startup or pipe failures.
        child.once("error", () => send({type:"error", text:"Could not launch Python. Run uv sync in the repository root."}));
        child.once("close", () => {
          if (busy) send({type:"error", text:"RCA stopped before responding. Check the server terminal."});
          busy = false;
          child = undefined;
        });
        const lines = createInterface({input: child.stdout});
        lines.on("line", line => {
          let event;
          try { event = JSON.parse(line); } catch { return; }
          if (event.type === "answer" || event.type === "error") busy = false;
          send(event);
        });
      }
      child.stdin.write(JSON.stringify({question}) + "\n");
    });
    send({type:"ready"});
  });
  return hub;
}
