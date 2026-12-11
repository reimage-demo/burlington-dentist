import React, {useEffect, useRef, useState} from "react";
import {useAuthActions} from "@convex-dev/auth/react";
import {useMutation, usePaginatedQuery, useQuery} from "convex/react";
import {Inbox, CircleDot, PhoneCall, CircleCheck, PanelLeftClose, PanelLeftOpen, LogOut, ExternalLink, Bell, Search, X, Phone, Clock, Calendar, ChevronRight} from "lucide-react";
import {api} from "../../convex/_generated/api";
import {visitBrief} from "../../shared/brief";
import logo from "../../assets/brenner-mark.svg";

const queues = [
  {label:"All requests", icon:Inbox},
  {label:"New", icon:CircleDot},
  {label:"Contacted", icon:PhoneCall},
  {label:"Closed", icon:CircleCheck},
];
const formatter = new Intl.DateTimeFormat("en-US", {month:"short",day:"numeric",year:"numeric"});
const concernNames = {"Someone says I snore":"Snoring","I wake up tired":"Waking tired","My jaw hurts":"Jaw pain","I have a sleep apnea diagnosis":"Sleep apnea"};

function Status({value}) {
  return <span className={'status-chip status-'+value.toLowerCase()}>{value}</span>;
}

function RequestDialog({id, close}) {
  const dialog = useRef(null);
  const row = useQuery(api.requests.detail,{id});
  const update = useMutation(api.requests.updateStatus);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  async function change(value) {
    setSaving(true); setError("");
    try {await update({id,status:value});}
    catch {setError("Status could not be saved. Please try again.");}
    finally {setSaving(false);}
  }
  const brief=row && visitBrief(row.answers);
  return <dialog ref={dialog} className="request-dialog" aria-labelledby="request-name" onCancel={close}
    onClick={e=>{if(e.target===dialog.current && !e.nativeEvent.composedPath().includes(dialog.current.firstElementChild)) close();}}>
    <div className="request-detail">
      <div className="detail-header"><div><small>Callback request</small><h2 id="request-name">{row?.name || "Request details"}</h2></div>
        <button className="icon-button" aria-label="Close request" onClick={close} autoFocus><X/></button></div>
      {row === undefined ? <p role="status">Loading request…</p> : !row ? <p>This request is unavailable.</p> : <>
        <div className="contact-strip">
          <div><Phone/><span>Phone<a href={"tel:"+row.phone.replace(/[^+0-9]/g,"")}>{row.phone}</a></span></div>
          <div><Clock/><span>Best time to call<strong>{row.callback}</strong></span></div>
          <div><Calendar/><span>Received<strong>{formatter.format(row._creationTime)}</strong></span></div>
        </div>
        <div className="status-field"><label htmlFor="request-status">Callback status</label>
          <select id="request-status" disabled={saving} value={row.status} onChange={e=>change(e.target.value)}>
            {queues.slice(1).map(q=><option key={q.label}>{q.label}</option>)}</select>
          {saving && <small role="status">Saving…</small>}{error && <small role="alert">{error}</small>}</div>
        <section className="detail-section"><h3>Sleep &amp; jaw brief</h3><dl className="visit-notes">{brief.notes.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></section>
        <section className="detail-section"><h3>Questions for the visit</h3><ul>{brief.questions.map(q=><li key={q}>{q}</li>)}</ul>
        {brief.guidance && <p>{brief.guidance}</p>}</section>
      </>}
    </div>
  </dialog>;
}

function WorkspaceBar({term, setTerm, viewNew}) {
  const [open,setOpen] = useState(false);
  const searchBox = useRef(null);
  const disclosure = useRef(null);
  const bell = useRef(null);
  const latest = useQuery(api.requests.queue, {name:"",status:"New",paginationOpts:{numItems:5,cursor:null}});
  const hasNew = Boolean(latest?.page.length);
  useEffect(()=>{
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==="k" && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        setOpen(false);
        searchBox.current.focus();
      }
      if (open && event.key==="Escape") {setOpen(false);bell.current.focus();}
    }
    function dismiss(event) {
      if (!disclosure.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("keydown",onKey);
    if (open) {
      document.addEventListener("pointerdown",dismiss);
      document.addEventListener("focusin",dismiss);
    }
    return ()=>{
      document.removeEventListener("keydown",onKey);
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("focusin",dismiss);
    };
  },[open]);
  return <div className="workspace-bar">
    <label className="search-box"><Search size={17}/>
      <input ref={searchBox} type="search" aria-label="Search by name" placeholder="Search this queue by name"
        maxLength={100} value={term} onChange={e=>setTerm(e.target.value)}/>
    </label>
    <div className="bar-actions">
      <div className="notification-control" ref={disclosure}>
        <button className="bar-icon" ref={bell} type="button" aria-label={hasNew?"Notifications, new callbacks waiting":"Notifications"}
          title="Callback notifications" aria-controls="callback-notifications" aria-expanded={open} onClick={()=>setOpen(!open)}>
          <Bell/>{hasNew && <span className="notification-dot"/>}</button>
        <section id="callback-notifications" className="notification-panel" hidden={!open} aria-label="Callback notifications">
          <h2>New callbacks</h2>
          {!latest ? <p>Loading…</p> : hasNew ? <ul>{latest.page.map(row=><li key={row._id}><strong>{row.name}</strong><small>{formatter.format(row.received)}</small></li>)}</ul> : <p>No callbacks are waiting in the New queue.</p>}
          <button className="secondary" onClick={()=>{setOpen(false); viewNew();}}>View new requests</button>
        </section>
      </div>
      <a className="bar-icon" href="../" aria-label="Practice website" title="Practice website"><ExternalLink/></a>
    </div>
  </div>;
}

export function Workspace() {
  const {signOut}=useAuthActions();
  const [active,setActive]=useState("All requests");
  const [compact,setCompact]=useState(()=>{if(matchMedia("(max-width:720px)").matches) return true;try{return localStorage.getItem("brenner:compact-sidebar")==="true";}catch{return false;}});
  const [term,setTerm]=useState("");
  const [search,setSearch]=useState("");
  const [selected,setSelected]=useState(null);
  const title=useRef(null);
  const opener=useRef(null);
  useEffect(()=>{const timer=setTimeout(()=>setSearch(term.trim()),180);return ()=>clearTimeout(timer);},[term]);
  const args=active==="All requests"?{name:search}:{name:search,status:active};
  const {results,status,loadMore}=usePaginatedQuery(api.requests.queue,args,{initialNumItems:25});
  function toggle() {
    setCompact(!compact);
    try {if(!matchMedia("(max-width:720px)").matches) localStorage.setItem("brenner:compact-sidebar",String(!compact));}catch{}
  }
  function close() {
    setSelected(null);
    requestAnimationFrame(()=>{(opener.current?.isConnected?opener.current:title.current)?.focus();});
  }
  return <div className={'staff-shell'+(compact?' compact':'')}>
    <aside className="staff-sidebar">
      <a className="workspace-brand" href="../" aria-label="The Burlington Dentist home"><img src={logo} alt=""/><span>The Burlington Dentist<small>Staff portal</small></span></a>
      <button className="rail-toggle" onClick={toggle} aria-label={compact?"Expand sidebar":"Collapse sidebar"} title={compact?"Expand sidebar":"Collapse sidebar"} aria-expanded={!compact}>
        {compact?<PanelLeftOpen/>:<PanelLeftClose/>}<span>Collapse sidebar</span></button>
      <nav aria-label="Callback queues">{queues.map(({label,icon:Icon})=><button key={label} aria-current={label===active?"page":undefined} aria-label={label} title={label} onClick={()=>{setActive(label);if(matchMedia("(max-width:720px)").matches)setCompact(true);}}><Icon/><span>{label}</span></button>)}</nav>
      <div className="rail-bottom">
        <button onClick={()=>signOut()} aria-label="Sign out" title="Sign out"><LogOut/><span>Sign out</span></button></div>
    </aside>
    <section className="staff-content" aria-label="Callback inbox">
      <WorkspaceBar term={term} setTerm={setTerm} viewNew={()=>{
        setActive("New");setTerm("");setSearch("");title.current?.focus();
      }}/>
      <div className="inbox-page"><h1 ref={title} tabIndex="-1">{active==="All requests"?"Callback requests":active+" requests"}</h1>
        <div className="inbox-panel">
        <div className="queue-columns" aria-hidden="true"><span>Patient</span><span>Call preference</span><span>Received</span><span>Status</span><span/></div>
        {status==="LoadingFirstPage"?<p className="queue-empty" role="status">Loading requests…</p>:!results.length?<p className="queue-empty" role="status">{search?"No matching requests in this queue.":"No requests in this queue."}</p>:null}
        <ul className="queue-list">{results.map(row=><li key={row._id}><button className="queue-row" onClick={event=>{opener.current=event.currentTarget;setSelected(row._id);}}>
          <span className="patient"><strong>{row.name}</strong><small>{row.concerns.map(c=>concernNames[c]||c).join(" · ")}</small></span>
          <span className="call-window">{row.callback}</span><time dateTime={new Date(row.received).toISOString()}>{formatter.format(row.received)}</time>
          <Status value={row.status}/><ChevronRight size={16} aria-hidden="true"/></button></li>)}</ul>
        {status==="CanLoadMore"&&<button className="load-more secondary" onClick={()=>loadMore(25)}>Load more requests</button>}
        {status==="LoadingMore"&&<p className="queue-empty" role="status">Loading more requests…</p>}
        </div>
      </div>
    </section>
    {selected && <RequestDialog id={selected} close={close}/>}
  </div>;
}
