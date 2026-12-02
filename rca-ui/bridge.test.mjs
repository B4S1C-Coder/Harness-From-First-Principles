import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {createServer} from "node:http";
import {PassThrough} from "node:stream";
import {EventEmitter} from "node:events";
import {WebSocket} from "ws";
import {bindChat} from "./bridge.mjs";

test("session forwards ordered calls and keeps its worker for follow-ups", async t => {
  const server=createServer(), child=new EventEmitter();
  child.stdin=new PassThrough(); child.stdout=new PassThrough();
  let workers=0;
  const stopped = new Promise(resolve => { child.kill=resolve; });
  const hub=bindChat(server,()=>{},()=>{workers++;return child;});
  server.listen(0,"127.0.0.1"); await once(server,"listening");
  const host="127.0.0.1:"+server.address().port;
  const ws=new WebSocket("ws://"+host+"/api/chat",{origin:"http://"+host});
  t.after(()=>{ws.terminate(); hub.close(); server.close();});
  const next=async()=>JSON.parse((await once(ws,"message"))[0]);
  assert.equal((await next()).type,"ready");
  let written=once(child.stdin,"data");
  ws.send(JSON.stringify({question:"Investigate"}));
  assert.equal(JSON.parse((await written)[0]).question,"Investigate");
  ws.send(JSON.stringify({question:"Duplicate"})); assert.equal((await next()).type,"rejected");
  for(const event of [{type:"tool_start",id:"A"},{type:"tool_end",id:"A"},{type:"answer",text:"Result"}]){
    const received=next(); child.stdout.write(JSON.stringify(event)+"\n");assert.deepEqual(await received,event);
  }
  written=once(child.stdin,"data");
  ws.send(JSON.stringify({question:"Follow up"}));await written;assert.equal(workers,1);
  ws.close();await stopped;
});
