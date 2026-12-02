"use client";
import {useEffect, useReducer, useRef, useState} from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {updateTranscript} from "./transcript.mjs";
import Field from "./field";
import {Icon} from "./icons";

const starters = [
  ["pulse","Investigate a failure","Why did the Popular feed fail? Check the application logs and cite the evidence."],
  ["search","Trace a request","Trace the request with ID "],
  ["book","Research a behavior","Which documented framework behavior could explain "]
];
const roles = {Coordinator:"Coordinator", analyze_logs:"Log investigator",research_mcp:"Research agent"};

function TraceItem({call}) {
  const [expanded,setExpanded]=useState(false);
  return <details onToggle={e=>setExpanded(e.currentTarget.open)} className={"traceItem "+(call.parent?"nested":"")}>
    <summary><i className={"mark "+call.status}/><span><b>{call.name}</b><small>{roles[call.agent] || call.agent} · {call.status}</small></span><Icon name="chevron" size={14}/></summary>
    {expanded && <div className="payload"><strong>Arguments</strong><pre>{JSON.stringify(call.arguments,null,2)}</pre>
      {call.result !== undefined && <><strong>Result</strong><pre>{JSON.stringify(call.result,null,2)}</pre></>}</div>}
  </details>;
}

export default function Workspace() {
  const [generation,reset]=useState(0), [state,setState]=useState("Connecting"), [busy,setBusy]=useState(false);
  const [text,setText]=useState("");
  const [messages,dispatch]=useReducer(updateTranscript, []);
  const calls=messages.filter(entry=>entry.type==="tool_start");
  const [turn,setTurn]=useState(0);
  const socket=useRef(null), input=useRef(null), transcript=useRef(null), follow=useRef(true), inFlight=useRef(false);
  useEffect(()=>{
    let disposed=false;
    const ws=new WebSocket("ws://"+location.host+"/api/chat");socket.current=ws;
    function finish(){inFlight.current=false;setBusy(false);}
    ws.onmessage=({data})=>{
      if(disposed)return;
      const event=JSON.parse(data);
      if(event.type==="ready")setState("Connected");
      dispatch(event);
      if(["answer","error","rejected"].includes(event.type)) finish();
    };
    ws.onclose=()=>{if(disposed)return;setState("Disconnected");
      dispatch({type:"disconnect"});
      if(inFlight.current) dispatch({type:"error",text:"Connection lost during this investigation. Start a new chat to reconnect."});
      finish();};
    return ()=>{disposed=true;ws.close();};
  },[generation]);
  useEffect(()=>{
    const pane=transcript.current;
    if(follow.current && pane) pane.scrollTop=pane.scrollHeight;
  },[messages,busy]);
  const running=calls.filter(c=>c.status==="running");
  function send(e){e?.preventDefault();const question=text.trim();
    if(!question || inFlight.current || socket.current?.readyState!==WebSocket.OPEN)return;
    socket.current.send(JSON.stringify({question}));inFlight.current=true;setBusy(true);
    follow.current=true;dispatch({type:"user",text:question});setText("");setTurn(t=>t+1);}
  function restart(){
    if ((messages.length || busy) && !window.confirm("Start a new chat and clear this session?"))return;
    inFlight.current=false;setBusy(false);dispatch({type:"reset"});follow.current=true;setText("");setTurn(0);
    setState("Connecting");reset(g=>g+1);}
  return <>
    <header className="top"><div className="topInner">
      <div className="brand"><span className="logo"><Icon name="activity" size={23}/></span>Faultline</div>
      <span className="divider"/><span className="workspaceLabel">RCA workspace</span>
      <span className={"connection "+(state==="Connected"?"online":"")}><i/>{state}</span>
    </div></header>
    <main><div className="pageTitle"><div><p className="eyebrow"><i/> INVESTIGATION CONSOLE</p><h1>Investigation workspace</h1></div>
      <button className="newChat" onClick={restart}><Icon name="plus" size={16}/> New chat</button></div>
    <section className="layout">
      <section className="panel conversation" aria-label="Conversation">
        <div className="panelHead"><span className="panelIcon"><Icon name="chat"/></span><h2>Agent chat</h2><span className="mode"><i/>{busy?"Investigating":"Standby"}</span></div>
        <div className="transcript" ref={transcript} onScroll={e=>{
          const pane=e.currentTarget;
          follow.current=pane.scrollHeight-pane.scrollTop-pane.clientHeight<48;
        }}>
        {!messages.length ? <div className="intro">
          <div className="signal"><div className="signalGrid"/><Field active={busy}/>
            <div className="signalText"><span className="signalTag"><Icon name="activity" size={15}/> RCA ENGINE</span><h3>Investigation<br/>copilot<span>.</span></h3></div>
            <span className="corner tl"/><span className="corner br"/>
          </div>
          <h3 className="startTitle">Where should we start?</h3>
          <p className="muted introCopy">Describe a symptom or share a request ID to investigate.</p>
          <div className="starters">{starters.map(([icon,label,prompt])=><button key={label} onClick={()=>{setText(prompt);input.current?.focus();}}><Icon name={icon} size={19}/>{label}</button>)}</div>
        </div> : messages.map((entry,index)=>{
          if(entry.type==="tool_start") return <TraceItem key={entry.id} call={entry}/>;
          const user=entry.type==="user", answer=entry.type==="answer";
          return <article key={index} className={"msg "+(user?"user":answer?"agent":"error")}>
            <span className="speaker"><Icon name={user?"chat":"activity"} size={15}/>
              {user?"You":answer?"RCA coordinator":"Session error"}</span>
            {answer ? <div className="markdown"><Markdown remarkPlugins={[remarkGfm]} skipHtml>{entry.text}</Markdown></div> :
              <div className="plain">{entry.text}</div>}
          </article>;
        })}
        {busy && !running.length && <p role="status" className="thinking"><i/>Investigating…</p>}</div>
        <form className="compose" onSubmit={send}><label className="sr" htmlFor="question">Investigation question</label>
          <textarea id="question" ref={input} rows="2" maxLength={6000} placeholder="Ask about an incident, error, or request ID…" value={text}
            onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/>
          <div className="composeFoot"><small>Enter to send <span>·</span> Shift + Enter for a new line</small><button className="send" disabled={!text.trim()||busy||state!=="Connected"}><Icon name="send" size={15}/>Send</button></div>
        </form>
      </section>
      <aside><section className="panel"><div className="panelHead"><span className="panelIcon"><Icon name="layers"/></span><h2>Agents</h2></div>
          <div className="agentList">{Object.entries(roles).map(([key,label])=><div key={key}><Icon name={key==="Coordinator"?"layers":key==="analyze_logs"?"pulse":"book"}/><span><b>{label}</b><small>{key==="Coordinator"?"Coordinates the investigation":key==="analyze_logs"?"Queries application logs":"Checks sources and documentation"}</small></span></div>)}</div>
      </section>
      <section className="panel session"><div className="sessionTitle"><Icon name="terminal" size={17}/><h2>Session details</h2></div>
        <dl><div><dt>Investigation turns</dt><dd>{turn}</dd></div><div><dt>Tool calls</dt><dd>{calls.length}</dd></div><div><dt>Transport</dt><dd>WebSocket</dd></div></dl>
      </section></aside>
    </section></main>
  </>;
}
