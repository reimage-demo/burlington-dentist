import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {ConvexReactClient, useConvexAuth, useMutation, usePaginatedQuery} from "convex/react";
import {ConvexAuthProvider, useAuthActions} from "@convex-dev/auth/react";
import {api} from "../../convex/_generated/api";
import {deploymentUrl} from "../../shared/client";
import {Brief} from "../../shared/VisitBrief";
import "../../shared/app.css";

function Login() {
  const {signIn} = useAuthActions();
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("flow","signIn");
    setError(""); setBusy(true);
    try {await signIn("password",form);}
    catch {setError("Sign-in failed. Check your email and password and try again.");}
    finally {setBusy(false);}
  }
  return <form onSubmit={login} className="card"><h1>Staff login</h1>
    <label>Email<input name="email" type="email" autoComplete="username" required/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
    <button disabled={busy}>Sign in</button>{error && <p role="alert">{error}</p>}</form>;
}

function Request({row}) {
  const update = useMutation(api.requests.updateStatus);
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  async function changeStatus(status) {
    setPending(true); setError("");
    try {await update({id:row._id,status});}
    catch {setError("Couldn’t save the status. Try again.");}
    finally {setPending(false);}
  }
  return <details className="card"><summary><b>{row.name}</b> · {row.status}<small>{new Date(row._creationTime).toLocaleString()} · {row.answers.goal}</small></summary>
    <p><a href={"tel:"+row.phone.replace(/[^+0-9]/g,"")}>{row.phone}</a> · {row.callback}</p>
    <label>Callback status<select value={row.status} disabled={pending} onChange={e=>changeStatus(e.target.value)}>
      {["New","Contacted","Closed"].map(s=><option key={s}>{s}</option>)}</select></label>
    {error && <p role="alert">{error}</p>}<Brief answers={row.answers}/></details>;
}
function Inbox() {
  const {results,status,loadMore} = usePaginatedQuery(api.requests.inbox,{}, {initialNumItems:20});
  return <><h1>Callback requests</h1>
    {status === "LoadingFirstPage" ? <p>Loading requests…</p> : !results.length && <p>No callback requests yet.</p>}
    {results.map(row=><Request key={row._id} row={row}/>)}
    {status === "CanLoadMore" && <button onClick={()=>loadMore(20)}>Load earlier requests</button>}</>;
}
class InboxBoundary extends React.Component {
  state = {failed:false};
  static getDerivedStateFromError() {return {failed:true};}
  render() {return this.state.failed ? <p role="alert">The inbox is unavailable. Sign in again or contact the portal administrator.</p> : this.props.children;}
}
function Portal() {
  const {isAuthenticated,isLoading} = useConvexAuth();
  const {signOut} = useAuthActions();
  if (isLoading) return <p>Checking staff access…</p>;
  if (!isAuthenticated) return <Login/>;
  return <><button className="secondary" onClick={()=>signOut()}>Sign out</button><InboxBoundary><Inbox/></InboxBoundary></>;
}
createRoot(document.getElementById("root")).render(<ConvexAuthProvider client={new ConvexReactClient(deploymentUrl)} storage={window.sessionStorage}><Portal/></ConvexAuthProvider>);
