import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {ConvexReactClient, useConvexAuth} from "convex/react";
import {ConvexAuthProvider, useAuthActions} from "@convex-dev/auth/react";
import {Workspace} from "./Workspace";
import {deploymentUrl} from "../../shared/client";

import "../../shared/app.css";
import "./workspace.css";
import logo from "../../assets/brenner-mark.svg";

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
  return <form onSubmit={login} className="login-card" aria-labelledby="login-heading">
    <a className="brand login-brand" href="../" aria-label="The Burlington Dentist home">
      <img src={logo} width="54" height="64" alt=""/>
      <span>The Burlington Dentist<small>Bethaney B. Brenner, DMD</small></span>
    </a>
    <h1 id="login-heading">Staff login</h1>
    <label>Email<input name="email" type="email" autoComplete="username" required/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
    <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>{error && <p role="alert">{error}</p>}</form>;
}

class InboxBoundary extends React.Component {
  state = {failed:false};
  static getDerivedStateFromError() {return {failed:true};}
  render() {return this.state.failed ? <p role="alert">The inbox is unavailable. <button onClick={this.props.signOut}>Sign out</button></p> : this.props.children;}
}
function Portal() {
  const {isAuthenticated,isLoading} = useConvexAuth();
  const {signOut} = useAuthActions();
  if (isLoading) return <p>Checking staff access…</p>;
  if (!isAuthenticated) return <Login/>;
  return <InboxBoundary signOut={signOut}><Workspace/></InboxBoundary>;
}
createRoot(document.getElementById("root")).render(<ConvexAuthProvider client={new ConvexReactClient(deploymentUrl)} storage={window.sessionStorage}><Portal/></ConvexAuthProvider>);
