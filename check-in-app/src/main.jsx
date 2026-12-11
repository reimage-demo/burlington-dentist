import React, {useCallback, useEffect, useRef, useState} from "react";
import {createRoot} from "react-dom/client";
import {ConvexHttpClient} from "convex/browser";
import {api} from "../../convex/_generated/api";
import {deploymentUrl} from "../../shared/client";
import {Brief} from "../../shared/VisitBrief";
import {concerns, frequencies, breathing, locations, timings, windows, hasSleep, relevantHistory} from "../../shared/brief";
import "../../shared/app.css";

import {attachDictation} from "./dictation";
import "./check-in.css";
import {CallbackTime} from "./CallbackTime";

const stepTitles = ["Sleep & jaw check-in", "Your symptoms", "Additional details (optional)", "Contact details & review"];
const client = new ConvexHttpClient(deploymentUrl);
function Choices({title, items, value, change, multiple=false}) {
  return <div className="card question"><fieldset><legend>{title}</legend>{items.map(item =>
    <label className="choice" key={item}><input type={multiple ? "checkbox" : "radio"} name={title}
      checked={multiple ? value.includes(item) : value === item} required={!multiple}
      onChange={() => change(multiple ? (value.includes(item) ? value.filter(x => x !== item) : [...value,item]) : item)}/>{item}</label>
  )}</fieldset></div>;
}
function DictatedQuestion({id, label, initialValue, onCommit, maxLength, required=false, listening, setListening}) {
  const field = useRef(null);
  const mic = useRef(null);
  const status = useRef(null);
  useEffect(() => attachDictation({
    field:field.current, button:mic.current, status:status.current, onCommit, setListening:active => setListening(active ? id : null)
  }), [id, onCommit, setListening]);
  return <div className="card question">
    <div className="goal-heading">
      <label htmlFor={id}>{label}</label>
      <button ref={mic} type="button" className="secondary mic-button" hidden
        aria-label="Voice to text" aria-controls={id} disabled={Boolean(listening && listening !== id)} title="Voice to text">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4m-4 0h8"/>
        </svg><span aria-hidden="true"/>
      </button>
    </div>
    <textarea id={id} ref={field} required={required} maxLength={maxLength} rows="3" defaultValue={initialValue}
      onChange={event => onCommit(event.target.value)} aria-describedby={id+"-voice-status"}/>
    <p ref={status} id={id+"-voice-status"} className="voice-status" role="status" hidden/>
  </div>;
}
function CheckIn() {
  const [step, setStep] = useState(1);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [draft, setDraft] = useState({concerns:[], goal:""});
  const [listening, setListening] = useState(null);
  const setGoal = useCallback(goal => setDraft(old => ({...old, goal})), []);
  const setPriorCare = useCallback(priorCare => setDraft(old => ({...old, priorCare})), []);
  const [includeHistory, setIncludeHistory] = useState(true);
  const [contact, setContact] = useState({name:"", phone:"", callback:windows[0]});
  const [available, setAvailable] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const token = useRef(null);
  const heading = useRef(null);
  const change = key => value => setDraft(old => ({...old, [key]:value}));
  const answers = {concerns:draft.concerns, goal:draft.goal.trim(), frequency:draft.frequency};
  if (hasSleep(draft.concerns)) answers.breathing = draft.breathing;
  if (draft.concerns.includes(concerns[2])) Object.assign(answers,{location:draft.location,timing:draft.timing});
  const history = relevantHistory(draft.concerns);
  if (includeHistory) {
    for (const q of history) if (draft[q.key]) answers[q.key] = draft[q.key];
    if (draft.priorCare?.trim()) answers.priorCare = draft.priorCare.trim();
  }
  function go(next) {
    setError(""); setHasNavigated(true); setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
    if (next === 4) client.query(api.requests.available, {}).then(setAvailable).catch(() => setAvailable(false));
  }
  async function send(event) {
    event.preventDefault();
    if (busy || available !== true || sent) return;
    const digits = contact.phone.replace(/\D/g, "");
    if (!contact.name.trim()) {setError("Enter your first name so the office knows whom to ask for."); return;}
    if (!/^[+() .0-9-]+$/.test(contact.phone.trim()) || digits.length < 7 || digits.length > 15) {
      setError("Enter a phone number with 7 to 15 digits so the office can call you."); return;
    }
    setBusy(true); setError("");
    try {
      // getRandomValues also works on local HTTP phone previews.
      token.current ??= Array.from(crypto.getRandomValues(new Uint8Array(18)),
        byte => byte.toString(16).padStart(2, "0")).join("");
      await client.mutation(api.requests.submit, {token:token.current, answers, name:contact.name.trim(),
        phone:contact.phone.trim(), callback:contact.callback, consent:true});
      setSent(true);
      requestAnimationFrame(() => heading.current?.focus());
    } catch {setError("We couldn’t confirm your request. Check your contact details and try again, or call (860) 673-7155.");}
    finally {setBusy(false);}
  }
  return <div className="check-in-step" key={step}>
    <p className="screen step-progress">For adults · Step {step} of 4</p>
    <h1 ref={heading} tabIndex="-1">{sent ? "Callback requested" : stepTitles[step - 1]}</h1>
    {hasNavigated && <div className="step-skeleton" aria-hidden="true"><i/><i/><i/></div>}
    <div className={hasNavigated ? "step-content entering" : "step-content"}>
    {step === 1 && <form onSubmit={e=>{e.preventDefault(); if(draft.concerns.length) go(2); else setError("Choose at least one concern.");}}>
      <p>What brought you here today? Choose all that apply. On the last step, you can review your notes and leave your first name and phone number for a callback. Your answers stay in this tab until you send them.</p>
      <Choices title="What have you noticed?" items={concerns} value={draft.concerns} change={change("concerns")} multiple/>
      <div className="actions step-actions"><button>Continue</button></div></form>}
    {step === 2 && <form onSubmit={e=>{e.preventDefault(); if(listening) return; if(answers.goal) go(3); else setError("Tell us what you want help with.");}}>
      <Choices title="How often does this bother you?" items={frequencies} value={draft.frequency} change={change("frequency")}/>
      {hasSleep(draft.concerns) && <Choices title="Has anyone noticed breathing pauses or gasping while you sleep?" items={breathing} value={draft.breathing} change={change("breathing")}/>}
      {draft.concerns.includes(concerns[2]) && <><Choices title="Where do you feel the jaw discomfort?" items={locations} value={draft.location} change={change("location")}/>
        <Choices title="When do you feel it?" items={timings} value={draft.timing} change={change("timing")}/></>}
      <DictatedQuestion id="goal" label="What would you most like help with?" initialValue={draft.goal} onCommit={setGoal}
        maxLength={400} required listening={listening} setListening={setListening}/>
      <div className="actions step-actions"><button type="button" className="secondary" onClick={()=>go(1)}>Back</button><button disabled={Boolean(listening)}>Continue</button></div></form>}
    {step === 3 && <form onSubmit={e=>{e.preventDefault(); if (!listening) {setIncludeHistory(true); go(4);}}}>
        <p>Answer any questions you’d like Dr. Brenner to know about, or skip to your contact details.</p>
        <button type="button" className="secondary" disabled={Boolean(listening)} onClick={()=>{setIncludeHistory(false); go(4);}}>Skip optional details</button>
        {history.map(q => <fieldset className="history-question" key={q.key}><legend>{q.label}</legend>
          <div className="answer-options">{q.options.map(option =>
            <button type="button" key={option} aria-pressed={draft[q.key] === option}
              onClick={()=>change(q.key)(draft[q.key] === option ? "" : option)}>{option}</button>
          )}</div>
        </fieldset>)}
        <DictatedQuestion id="prior-care" label="What have you already tried, and did it help?"
          initialValue={draft.priorCare || ""} onCommit={setPriorCare} maxLength={240} listening={listening} setListening={setListening}/>
      <div className="actions step-actions"><button type="button" className="secondary" onClick={()=>go(2)}>Back</button><button disabled={Boolean(listening)}>Continue to contact details</button></div></form>}
    {step === 4 && <>
      {sent ? <p role="status">Your request reached Dr. Brenner’s office. Staff will call you at {contact.phone}.</p>
        : available === false ? <p className="screen">To discuss your brief, call Dr. Brenner’s office at <a href="tel:+18606737155">(860) 673-7155</a>.</p>
        : <form id="callback" className="card contact" onSubmit={send}>
          <h2>Where can we reach you?</h2>
          <label>First name<input name="name" readOnly={busy} autoComplete="given-name" required maxLength="100" value={contact.name} onChange={e=>setContact({...contact,name:e.target.value})}/></label>
          <label>Phone number<input name="phone" readOnly={busy} type="tel" autoComplete="tel" required maxLength="30" value={contact.phone} onChange={e=>setContact({...contact,phone:e.target.value})}/></label>
          <CallbackTime value={contact.callback} disabled={busy} onChange={callback=>setContact({...contact, callback})}/>
        </form>}
      <Brief answers={answers}/>
      <div className="actions"><button className="secondary" onClick={()=>window.print()}>Print or save PDF</button></div>
      {!sent && available !== false && <div className="screen">
        <label className="choice"><input form="callback" type="checkbox" required/>Share these notes and my contact details with Dr. Brenner’s office so staff can call me.</label>

      </div>}
      <div className="actions step-actions">{!sent && !busy && <button className="secondary" onClick={()=>go(3)}>Back</button>}
      {!sent && available !== false && <button form="callback" disabled={busy || available !== true}>{busy ? "Sending…" : "Send my notes and request a call"}</button>}</div>
      </>}
    {error && <p role="alert">{error}</p>}
    </div>
  </div>;
}
createRoot(document.getElementById("root")).render(<CheckIn/>);
