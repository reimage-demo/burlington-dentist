import React from "react";
import { visitBrief } from "./brief";

export function Brief({ answers }) {
  const { notes, questions, guidance } = visitBrief(answers);
  return <section className="brief">
    <h2>Your sleep &amp; jaw notes</h2>
    <dl>{notes.map(([label, value]) => <React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}</dl>
    <h3>Questions for your visit</h3>
    <ul>{questions.map(q => <li key={q}>{q}</li>)}</ul>
    {guidance && <p>{guidance}</p>}
  </section>;
}
