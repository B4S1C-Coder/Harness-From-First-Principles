import {createServer} from "node:http";
import next from "next";
import {bindChat} from "./bridge.mjs";

const dev = !process.argv.includes("--production");
const hostname = "127.0.0.1";
const port = Number(process.env.PORT || 3000);
const app = next({dev, hostname, port, webpack:true});
await app.prepare();
const server = createServer(app.getRequestHandler());
bindChat(server, app.getUpgradeHandler());
server.listen(port, hostname, () => console.log(`Faultline listening on http://${hostname}:${port}`));
