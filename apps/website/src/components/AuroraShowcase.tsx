"use client";

import React,{useState} from "react";
import Link from "next/link";
import { ArrowRight, Activity, BarChart3, CheckCircle2, Database, Fingerprint, FlaskConical, Layers3, LockKeyhole, ShieldCheck, UsersRound, FileText, GitBranch, Target, Workflow, Server } from "lucide-react";
import { ProductPreview } from "./SpectrumMarketing";

const domains = [
 {id:"research",name:"Quantitative research",icon:BarChart3,color:"cyan",headline:"Understand model behavior across market cohorts.",description:"Study three research books, review baseline comparisons and inspect temporal evidence before interpreting a research score.",href:"/quantitative-research",features:[["Growth · Value · Russell 2000","Separate book-specific evaluation"],["Temporal validation","Purged walk-forward methodology"],["Research watchlists","Organize your own research universe"]]},
 {id:"models",name:"Machine learning",icon:FlaskConical,color:"purple",headline:"From model artifact to governed inference.",description:"Explore verified model versions, exact feature schemas, experiment evidence and protected research inference. No unwarranted live-performance claim.",href:"/ml-intelligence",features:[["Model registry","Versioned research artifacts"],["Inference studio","Schema-validated single and batch requests"],["Experiment intelligence","Compare retrospective evidence"]]},
 {id:"data",name:"Data intelligence",icon:Database,color:"green",headline:"Trace every result back to its data.",description:"Inspect dataset provenance, coverage and feature exclusions. Unverified point-in-time history remains visible instead of being silently assumed.",href:"/data-intelligence",features:[["Data catalog","Versioned sources and lineage"],["Feature schemas","Registered inputs and exclusions"],["PIT readiness","External blockers and limitations"]]},
 {id:"ops",name:"Governance & MLOps",icon:ShieldCheck,color:"blue",headline:"Monitor health without confusing it with prediction skill.",description:"Review operational evidence, model governance, independent validation and recovery readiness within the protected research boundary.",href:"/model-governance",features:[["Research-only policy","Non-overridable model restrictions"],["Operational monitoring","Drift, incidents and backups"],["Independent validation","Sealed prospective outcomes"]]},
] as const;

export function AuroraProductExplorer(){
 const [index,setIndex]=useState(0); const active=domains[index];const Icon=active.icon;
 return <div className="aurora-explorer">
  <div className="aurora-explorer-tabs" role="group" aria-label="Explore FlowOS platform">
   {domains.map((d,i)=><button key={d.id} type="button" onClick={()=>setIndex(i)} aria-pressed={index===i} className={index===i?"selected":""}><d.icon size={21}/><span>{d.name}</span><ArrowRight size={15}/></button>)}
  </div>
  <div className="aurora-explorer-content" data-tone={active.color}>
   <div className="aurora-explorer-copy"><span className="aurora-feature-symbol"><Icon size={32}/></span><h3>{active.headline}</h3><p>{active.description}</p><Link href={active.href} className="sp-btn sp-btn-primary">Explore {active.name.toLowerCase()} <ArrowRight size={17}/></Link></div>
   <div className="aurora-product-frame">
    {index===0?<ProductPreview/>:<div className="aurora-workspace-preview"><div className="aurora-preview-top"><span><Layers3 size={17}/> FlowOS workspace</span><span>Illustrative preview</span></div><div className="aurora-workspace-preview-inner"><div className="aurora-workspace-side">{[Layers3,FlaskConical,Database,Target,Activity].map((I,i)=><div key={i}><I size={17}/></div>)}</div><div className="aurora-workspace-preview-main"><h4>{active.name}</h4><div className="aurora-preview-banner"><Icon size={26}/><div><strong>{active.features[0][0]}</strong><small>{active.features[0][1]}</small></div></div>{active.features.slice(1).map(f=><div className="aurora-preview-row" key={f[0]}><span className="aurora-preview-row-icon"><CheckCircle2 size={19}/></span><div><strong>{f[0]}</strong><small>{f[1]}</small></div></div>)}<div className="aurora-preview-foot"><LockKeyhole size={13}/> Authorized research access only</div></div></div></div>}
   </div>
  </div>
 </div>
}
const roles = [
 {name:"Research teams",description:"Compare documented model evidence, analyze equity books and curate research watchlists.",href:"/solutions/research-teams",icon:BarChart3,tone:"cyan"},
 {name:"ML engineering",description:"Track model artifacts, feature schemas, experiments and bounded inference.",href:"/solutions/ml-engineering",icon:FlaskConical,tone:"purple"},
 {name:"Risk & compliance",description:"Review restrictions, evidence, identity access and operational governance.",href:"/solutions/risk-compliance",icon:ShieldCheck,tone:"green"},
];
export function AuroraRoles(){return <div className="aurora-role-grid">{roles.map(r=><Link href={r.href} key={r.href} data-tone={r.tone} className="aurora-role-card"><div className="aurora-role-visual"><r.icon size={48}/><div className="aurora-role-pattern" aria-hidden="true"/></div><h3>{r.name}</h3><p>{r.description}</p><span>Explore solution <ArrowRight size={16}/></span></Link>)}</div>}
const layers=[
 {t:"Experience",d:"Corporate website · protected research workspace",i:Layers3,c:"blue"},
 {t:"Identity & access",d:"Email verification · MFA · organization RBAC",i:Fingerprint,c:"purple"},
 {t:"Application services",d:"BFF · membership inquiries · audit",i:Server,c:"cyan"},
 {t:"Research services",d:"V4 model registry · data lineage · MLOps",i:FlaskConical,c:"green"},
];
export function ArchitectureFlow(){return <div className="aurora-flow">{layers.map((l,i)=><React.Fragment key={l.t}><div data-tone={l.c} className="aurora-layer"><span className="aurora-feature-symbol"><l.i size={25}/></span><div><strong>{l.t}</strong><p>{l.d}</p></div></div>{i<layers.length-1&&<span className="aurora-flow-connection" aria-hidden="true"><ArrowRight size={19}/></span>}</React.Fragment>)}</div>}
