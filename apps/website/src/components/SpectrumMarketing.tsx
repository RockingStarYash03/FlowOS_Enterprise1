"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BarChart3, CheckCircle2, Database, FlaskConical, Layers, Lock, ShieldCheck, Target } from "lucide-react";

const capabilities = [
  { name: "Machine intelligence", description: "Explore versioned models, evidence, calibrated outputs and research inference in a single studio.", href: "/ml-intelligence", icon: FlaskConical, color: "violet" },
  { name: "Quantitative research", description: "Investigate Growth, Value and Russell books with documented baselines and validation boundaries.", href: "/quantitative-research", icon: BarChart3, color: "blue" },
  { name: "Data lineage", description: "Understand dataset provenance, feature schemas, freshness and unresolved point-in-time requirements.", href: "/data-intelligence", icon: Database, color: "mint" },
  { name: "Model governance", description: "Inspect immutable research locks, lifecycle evidence and the separation between research and execution.", href: "/model-governance", icon: ShieldCheck, color: "blue" },
  { name: "Operations intelligence", description: "Monitor drift, incidents, scheduler state, recovery and readiness from a protected workspace.", href: "/mlops-monitoring", icon: Activity, color: "mint" },
  { name: "Independent validation", description: "Follow prospective evidence collection without inspecting sealed outcomes or rewriting missed captures.", href: "/research/russell-2000", icon: Target, color: "violet" },
] as const;

const books = [
  { name: "Growth", color: "violet", label: "Growth research book", href: "/research/growth", description: "Study model behavior across growth-oriented equity cohorts.", focus: ["Temporal evaluation", "Feature evidence", "Baseline comparison"] },
  { name: "Value", color: "blue", label: "Value research book", href: "/research/value", description: "Investigate value-oriented cohorts with explicit model limitations.", focus: ["Class distributions", "Calibration", "Model comparisons"] },
  { name: "Russell 2000", color: "mint", label: "Small-cap research book", href: "/research/russell-2000", description: "Track frozen shadow-model validation and operational capture readiness.", focus: ["Prospective evidence", "Artifact integrity", "Liquidity drift"] },
] as const;

const workflow = [
  { icon: Lock, name: "Verify access", description: "Sign up, verify your email, complete MFA and receive workspace approval." },
  { icon: Database, name: "Understand the data", description: "Inspect data quality, lineage, coverage and feature availability." },
  { icon: FlaskConical, name: "Research & compare", description: "Compare verified model artifacts and run bounded research inference." },
  { icon: ShieldCheck, name: "Monitor with trust", description: "Review drift, governance and prospective evidence without trading." },
];

export function ProductPreview() {
  const [book, setBook] = useState(0);
  const active = books[book];
  return (
    <div className="sp-product-stage" aria-label="Interactive illustrative FlowOS product preview">
      <div className="sp-stage-orbit sp-stage-orbit-a" /><div className="sp-stage-orbit sp-stage-orbit-b" />
      <div className="sp-preview">
        <div className="sp-preview-top"><div className="sp-window-dots"><i/><i/><i/></div><span>FlowOS / Research workspace</span><span className="sp-preview-status"><i/> Preview</span></div>
        <div className="sp-preview-body">
          <div className="sp-preview-rail" aria-hidden="true">{[Layers, BarChart3, FlaskConical, Database, ShieldCheck].map((Icon, i) => <span key={i} className={i === 1 ? "selected" : ""}><Icon size={16}/></span>)}</div>
          <div className="sp-preview-main">
            <div className="sp-preview-heading"><div><small>RESEARCH INTELLIGENCE</small><strong>Research overview</strong></div><ShieldCheck size={21}/></div>
            <div className="sp-preview-tabs" role="group" aria-label="Research book preview">
              {books.map((b,i)=><button key={b.name} type="button" aria-pressed={book === i} onClick={()=>setBook(i)} className={book===i?"active":""}>{b.name}</button>)}
            </div>
            <div className={"sp-preview-book sp-tone-"+active.color}>
              <div><small>{active.label}</small><strong>{active.name}</strong><p>{active.description}</p></div>
              <div className="sp-mosaic" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{opacity: 0.3 + ((i*7+book*3)%9)/13}} />)}</div>
            </div>
            <div className="sp-preview-grid">
              {active.focus.map((f,i)=><div key={f}><span className={"sp-mini-icon sp-tone-"+(["blue","violet","mint"][i])}>{i===0?<BarChart3 size={17}/>:i===1?<Database size={17}/>:<CheckCircle2 size={17}/>}</span><strong>{f}</strong><small>Research module</small></div>)}
            </div>
            <div className="sp-preview-footer"><span><Lock size={13}/> Research only</span><Link href={active.href}>Explore book <ArrowRight size={13}/></Link></div>
          </div>
        </div>
      </div>
      <div className="sp-float-card"><div className="sp-mini-icon sp-tone-mint"><ShieldCheck size={24}/></div><div><strong>Protected by design</strong><small>MFA + organization access</small></div></div>
    </div>
  );
}

export function CapabilityShowcase() {
  return <div className="sp-bento">
    {capabilities.map((c,i)=><Link href={c.href} key={c.href} className={"sp-bento-card sp-tone-"+c.color+" "+(i===0?"sp-bento-feature":"")}>
      <div className="sp-bento-top"><span className="sp-feature-icon"><c.icon size={27}/></span><ArrowRight size={21} className="sp-card-arrow"/></div>
      <div><h3>{c.name}</h3><p>{c.description}</p></div>
      {i===0&&<div className="sp-model-flow" aria-hidden="true"><span>Registry</span><i/><span>Evidence</span><i/><span>Inference</span></div>}
    </Link>)}
  </div>;
}

export function ResearchBooks() {
  return <div className="sp-book-grid">{books.map(b=><Link key={b.href} href={b.href} className={"sp-book-card sp-tone-"+b.color}><div className="sp-book-visual" aria-hidden="true"><div className="sp-book-ring"/><div className="sp-book-bars">{[46,80,64,91,72].map((h,i)=><i key={i} style={{height:h+"%"}}/>)}</div><span>{b.name}</span></div><div className="sp-book-content"><h3>{b.name}</h3><p>{b.description}</p><div className="sp-chip-row">{b.focus.map(f=><span key={f}>{f}</span>)}</div><span className="sp-link-label">Explore research <ArrowRight size={15}/></span></div></Link>)}</div>;
}

export function ResearchWorkflow() {
  return <div className="sp-workflow">{workflow.map((step,i)=><div key={step.name} className="sp-step"><div className={"sp-step-icon sp-tone-"+(["blue","violet","mint","blue"][i])}><step.icon size={25}/></div><h3>{step.name}</h3><p>{step.description}</p></div>)}</div>;
}
