"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, ClipboardCheck, Database, FileText, FlaskConical, ShieldCheck, UsersRound } from "lucide-react";

const steps=[
  {title:"Choose a research question",summary:"Explore book-specific evidence",icon:ClipboardCheck,headline:"Start with a question, not a prediction.",body:"Imagine a research team investigating whether a Russell 2000 model has useful historical ranking skill. Use the workspace to identify the book and inspect the appropriate evaluation scope.",items:["Book: Russell 2000","Available model and evaluation context","Research question and horizon"],href:"/research/russell-2000",link:"Explore Russell research"},
  {title:"Verify the inputs",summary:"Understand sources and missing evidence",icon:Database,headline:"Know exactly what the model sees.",body:"Review the data catalog and feature schemas. Inspect point-in-time limitations and excluded inputs before treating any evidence as reliable.",items:["Dataset provenance and coverage","Registered feature schema","Unresolved PIT acquisition requirements"],href:"/data-intelligence",link:"Explore data intelligence"},
  {title:"Evaluate research evidence",summary:"Compare using documented metrics",icon:FlaskConical,headline:"Compare models on the right basis.",body:"Inspect model versions, calibration evidence and retrospective comparisons against baselines. Authorized teams can run schema-validated research inference without enabling live trading.",items:["Model registry and model cards","Retrospective baseline comparisons","Single and batch research inference"],href:"/ml-intelligence",link:"Explore ML intelligence"},
  {title:"Review readiness",summary:"Keep validation and release states separate",icon:ShieldCheck,headline:"Make an accountable research decision.",body:"Review operational alerts, evidence integrity and prospective validation. Good system health does not establish predictive skill; production release remains disabled.",items:["MLOps and recovery evidence","Independent validation status","Research-only governance"],href:"/model-governance",link:"Explore governance"},
];
export function ClientWorkflow(){
  const [index,setIndex]=useState(0);const active=steps[index];
  return <section id="guided-evaluation" className="aurora-section aurora-container">
    <div className="aurora-section-head"><div><span className="aurora-overline">Guided product experience</span><h2>From a question<br/>to evidence.</h2></div><p>Follow an illustrative research workflow and discover what each FlowOS service helps your team investigate.</p></div>
    <div className="aurora-client-workflow"><div className="aurora-workflow-steps" role="group" aria-label="Research workflow steps">{steps.map((s,i)=><button key={s.title} type="button" className={index===i?"selected":""} aria-pressed={index===i} onClick={()=>setIndex(i)}><span className="aurora-summary-icon" data-tone={["blue","cyan","purple","green"][i]}><s.icon size={23}/></span><span><strong>{s.title}</strong><small>{s.summary}</small></span><ArrowRight size={16}/></button>)}</div>
    <article className="aurora-workflow-story" aria-live="polite"><div><span className="aurora-label">Illustrative research example</span><h3>{active.headline}</h3><p>{active.body}</p></div><div className="aurora-workflow-deliverables">{active.items.map(t=><span key={t}><CheckCircle2 size={17}/>{t}</span>)}</div><Link href={active.href} className="sp-text-link">{active.link}<ArrowRight size={16}/></Link></article></div>
  </section>
}

const evidence=[
  {title:"Technical architecture",description:"Review service boundaries, identity controls, internal V4 connectivity and the deployment roadmap.",href:"/architecture",icon:Database,cta:"Review architecture",tone:"blue"},
  {title:"Research evidence",description:"Understand retrospective results, methodological limitations and the independent validation requirements.",href:"/methodology",icon:FileText,cta:"Review methodology",tone:"purple"},
  {title:"Team evaluation",description:"Discuss your organization's research workflow, access requirements and an authorized local demonstration.",href:"/request-demo",icon:UsersRound,cta:"Plan a demonstration",tone:"green"},
];
const faq=[
  ["Is FlowOS an automated trading platform?","No. FlowOS is a quantitative research and model governance environment. Live trading execution and production promotion are intentionally disabled."],
  ["Can we evaluate FlowOS before selecting a plan?","Yes. Explore the public-facing product materials and request a local stakeholder demo. Proposed memberships are inquiries only; payment processing and paid entitlements are not enabled."],
  ["How do team members enter the research workspace?","Users create an account, complete email verification and MFA, and obtain authorized organization membership. Research access is checked by the application services."],
  ["What evidence is still required?","Independent prospective validation and external point-in-time data acquisition remain outstanding. Operational readiness does not prove that a model predicts future returns."],
];
export function ClientEvaluation(){
  return <section className="aurora-section aurora-container"><div className="aurora-section-head"><div><span className="aurora-overline">Enterprise evaluation</span><h2>Evaluate with clarity.</h2></div><p>Give technical and business stakeholders the details they need before considering research workspace adoption.</p></div><div className="aurora-evaluation-grid">{evidence.map(e=><article key={e.href} className="aurora-evaluation-card" data-tone={e.tone}><span className="aurora-summary-icon"><e.icon size={24}/></span><h3>{e.title}</h3><p>{e.description}</p><Link href={e.href}>{e.cta}<ArrowRight size={15}/></Link></article>)}</div><div className="aurora-evaluation-faq">{faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={16}/></summary><p>{a}</p></details>)}</div></section>
}
