import test from "node:test";
import assert from "node:assert/strict";
import {updateTranscript} from "./app/transcript.mjs";

test("nested results update in place across turns", () => {
  const entries = [
    {type:"user",text:"Investigate"},
    {type:"tool_start",id:"a"},
    {type:"tool_start",id:"b",parent:"a"},
    {type:"tool_end",id:"b",success:false,result:"missing"},
    {type:"tool_end",id:"a",success:true,result:"finding"},
    {type:"answer",text:"## Finding"},
    {type:"user",text:"Check again"},
    {type:"tool_start",id:"c"},
    {type:"disconnect"}
  ].reduce(updateTranscript, []);
  assert.deepEqual(entries.map(e=>e.id || e.text), ["Investigate","a","b","## Finding","Check again","c"]);
  assert.equal(entries[1].result,"finding");
  assert.equal(entries[2].status,"failed");
  assert.equal(entries[5].status,"interrupted");
  assert.deepEqual(updateTranscript(entries,{type:"reset"}),[]);
});
