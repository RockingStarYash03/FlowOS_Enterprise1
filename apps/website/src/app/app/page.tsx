"use client";
import React from "react";
import Link from "next/link";
import {useQuery} from "@tanstack/react-query";
import {Activity, ArrowRight, BarChart3, Database, FlaskConical, RefreshCw, ShieldCheck, Target, Layers, FileText, Sparkles, CreditCard, LockKeyhole, UsersRound} from "lucide-react";
import {Badge, Button, Card, Callout, Skeleton} from "@flowos/ui";
import {apiGet} from "@flowos/api-client";
import {useAuth} from "@flowos/auth";
import {AppShell} from "@/components/AppShell";
import {ProgressRing} from "@flowos/charts";

type Payload=Record<string,unknown>;
const getTotal=(payload:Payload|undefined,keys:string[]):number|null=>{
  if(!payload)return null;
  if(typeof payload.total==="number"&&Number.isFinite(payload.total)&&payload.total>=0)return payload.total;
  for(const k of keys){const v=payload[k];if(Array.isArray(v))return v.length;}
  return null;
};
const num=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null;
function fmt(v:number|null){return v===null?"—":v.toLocaleString();}
export default function ExecutiveOverviewPage(){
  const {session}=useAuth();const active=session.required_step==="ready";const org=session.active_org_id;
  const overview=useQuery({queryKey:["v4-overview",org],queryFn:()=>apiGet<Payload>("/api/enterprise/v4/overview"),enabled:active});
  const models=useQuery({queryKey:["v4-models",org],queryFn:()=>apiGet<Payload>("/api/enterprise/v4/models"),enabled:active&&session.permissions.includes("models:read")});
  const data=useQuery({queryKey:["v4-datasets",org],queryFn:()=>apiGet<Payload>("/api/enterprise/v4/datasets"),enabled:active&&session.permissions.includes("data:read")});
  const experiments=useQuery({queryKey:["v4-experiments",org],queryFn:()=>apiGet<Payload>("/api/enterprise/v4/experiments"),enabled:active&&session.permissions.includes("experiments:read")});
  const prosp=(overview.data?.prospective??null) as Payload|null;
  const mature=num(prosp?.mature_untouched_sessions??prosp?.mature_sessions??prosp?.collected_mature_untouched_sessions);
  const captures=num(prosp?.official_captured_sessions??prosp?.captured_sessions??prosp?.total_entries);
  const target=num(prosp?.required_mature_sessions)??120;
  const stats=[{label:"Registered models",v:getTotal(models.data,["items","models"]),icon:FlaskConical,t:"blue",href:"/app/studio",allowed:session.permissions.includes("models:read")},{label:"Datasets",v:getTotal(data.data,["items","datasets"]),icon:Database,t:"violet",href:"/app/data",allowed:session.permissions.includes("data:read")},{label:"Experiments",v:getTotal(experiments.data,["items","experiments"]),icon:BarChart3,t:"mint",href:"/app/experiments",allowed:session.permissions.includes("experiments:read")},{label:"Official captures",v:captures,icon:Target,t:"blue",href:"/app/validation",allowed:session.permissions.includes("validation:read")}];
  const modules=[{t:"Prediction Intelligence",d:"Search historical stocks and run verified V4 model replay.",p:"research:read",h:"/app/predictions",i:Sparkles,tone:"mint"},{t:"Quantitative Intelligence",d:"Book research and personal watchlists.",p:"research:read",h:"/app/quant",i:BarChart3,tone:"blue"},{t:"Machine Learning Studio",d:"Model versions, evidence and bounded inference.",p:"models:read",h:"/app/studio",i:FlaskConical,tone:"violet"},{t:"Data Intelligence",d:"Provenance and dataset readiness.",p:"data:read",h:"/app/data",i:Database,tone:"mint"},{t:"MLOps Command Center",d:"Health, drift and operational evidence.",p:"mlops:read",h:"/app/mlops",i:Activity,tone:"blue"},{t:"Risk & Governance",d:"Inspect model governance and restrictions.",p:"risk:read",h:"/app/risk",i:ShieldCheck,tone:"violet"},{t:"Research Reports",d:"Review authorized research documentation.",p:"reports:read",h:"/app/reports",i:FileText,tone:"mint"}];
  const ready=overview.isSuccess;const offline=overview.isError;
  return <AppShell title="Executive Overview" subtitle="Your unified research, governance and operational command center.">
    <section className="sp-workspace-hero aurora-dashboard-hero"><div><span className="sp-kicker">Research workspace</span><h2>Welcome, {session.user?.full_name?.split(" ")[0]||"researcher"}.</h2><p>Explore research evidence and operational health across your authorized organization.</p><div className="sp-workspace-badges"><Badge tone="aqua">SHADOW_ONLY</Badge><Badge tone={ready?"success":offline?"warning":"neutral"}>{ready?"Backend connected":offline?"Backend unavailable":"Checking connection"}</Badge></div></div><div className="aurora-dashboard-hero-actions"><Button variant="secondary" size="sm" onClick={()=>{void overview.refetch();if(stats[0].allowed)void models.refetch();if(stats[1].allowed)void data.refetch();if(stats[2].allowed)void experiments.refetch()}}><RefreshCw size={15}/>Refresh live data</Button>{session.permissions.includes("org:manage")&&<Link href="/app/membership" className="aurora-dashboard-link"><CreditCard size={16}/>Membership & access <ArrowRight size={15}/></Link>}</div></section>
    {offline&&<Callout tone="warning" title="V4 research backend currently unavailable">Connect the authorized V4 backend and its scoped server credentials. Unavailable metrics are displayed as dashes, not fabricated zeros.</Callout>}
    <div className="aurora-access-strip"><div><span className="aurora-access-icon"><UsersRound size={19}/></span><div><small>Active organization</small><strong>{session.active_membership?.org_name??(session.active_org_id?"Selected organization":"No organization selected")}</strong></div></div><div><span className="aurora-access-icon"><LockKeyhole size={19}/></span><div><small>Identity protection</small><strong>{session.mfa_verified?"MFA verified":"Verification required"}</strong></div></div><div><span className="aurora-access-icon"><ShieldCheck size={19}/></span><div><small>Model release policy</small><strong>Research only</strong></div></div></div>
    <div className="sp-dashboard-metrics">{stats.map(s=><div key={s.label} className={"sp-metric sp-tone-"+s.t}><div className="sp-metric-top"><span className="sp-feature-icon"><s.icon size={22}/></span>{s.allowed&&<Link href={s.href} aria-label={"Open "+s.label}><ArrowRight size={18}/></Link>}</div><small>{s.label}</small><strong>{s.allowed?fmt(s.v):"—"}</strong><p>{!s.allowed?"Restricted by role":s.v===null?"Live evidence unavailable":"From current research API"}</p></div>)}</div>
    <div className="grid gap-5 xl:grid-cols-12">
      <Card className="xl:col-span-7 space-y-4"><div className="flex items-center justify-between gap-2"><div><h2 className="sp-workspace-title">Platform inventory</h2><p className="text-xs" style={{color:"var(--fx-muted)"}}>Counts only; no simulated financial performance.</p></div><Layers size={21} style={{color:"var(--fx-royal)"}}/></div>
        {overview.isLoading?<Skeleton className="h-40"/>:<div className="sp-inventory-list">{stats.filter(s=>s.allowed).map(s=><div key={s.label}><label>{s.label}</label><span className="sp-inventory-track">{s.v!==null&&<span style={{width:Math.max(s.v===0?0:4, s.v/Math.max(1,...stats.map(x=>x.v??0))*100)+"%",background:s.t==="violet"?"#8266ed":s.t==="mint"?"#0ab7ba":"#2459d9"}}/>}</span><strong>{fmt(s.v)}</strong></div>)}</div>}
      </Card>
      <Card className="xl:col-span-5 space-y-4"><div className="flex items-center justify-between"><h2 className="sp-workspace-title">Independent validation</h2><ShieldCheck size={22} style={{color:"var(--fx-aqua)"}}/></div><div className="flex flex-wrap gap-5 items-center">{mature!==null&&target>0?<ProgressRing value={mature} max={target} size={118} label={mature+"/"+target} sublabel="Mature"/>:<div className="sp-unavailable-ring"><Target size={28}/><strong>— / {target}</strong><small>Awaiting live data</small></div>}<div className="flex-1 min-w-[130px]"><Badge tone="violet">Outcomes sealed</Badge><p className="text-sm mt-3" style={{color:"var(--fx-muted)"}}>Research evaluation remains pending. Production eligibility is disabled.</p>{session.permissions.includes("validation:read")&&<Link className="sp-text-link mt-3" href="/app/validation">Open validation center <ArrowRight size={15}/></Link>}</div></div></Card>
    </div>
    <div><h2 className="sp-workspace-title mb-4">Your research workspaces</h2><div className="sp-workspace-grid">{modules.filter(m=>session.permissions.includes(m.p)).map(m=><Link href={m.h} key={m.h} className={"sp-workspace-card sp-tone-"+m.tone}><span className="sp-feature-icon"><m.i size={24}/></span><div><h3>{m.t}</h3><p>{m.d}</p></div><ArrowRight size={18}/></Link>)}</div></div>
  </AppShell>
}
