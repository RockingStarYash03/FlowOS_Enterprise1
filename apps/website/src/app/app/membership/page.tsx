"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, CheckCircle2, CreditCard, FileClock, LockKeyhole, ShieldCheck, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@flowos/auth";
import { apiGet, apiPost, apiPatch } from "@flowos/api-client";
import { Badge, Button, Callout, Card, Skeleton } from "@flowos/ui";
import { INQUIRY_PLANS, type Inquiry, type InquiryCycle, type InquiryPlan, type InquiryStatus } from "@/lib/membership";
type Response = {items:Inquiry[];billing_enabled:false;commercial_entitlements_enabled:false;can_review:boolean};
const statusLabel:Record<InquiryStatus,string>={submitted:"Awaiting review",reviewed:"Reviewed – discussion only",declined:"Declined",withdrawn:"Withdrawn"};
export default function MembershipPage(){
  const {session}=useAuth(); const client=useQueryClient();
  const allowed=session.required_step==="ready" && (session.permissions.includes("org:manage")||Boolean(session.user?.is_platform_admin));
  const [plan,setPlan]=useState<InquiryPlan>("professional"), [cycle,setCycle]=useState<InquiryCycle>("monthly");
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const key=["membership-inquiries",session.user?.user_id,session.active_org_id];
  useEffect(()=>{setNotice("");setError("");},[session.active_org_id,session.user?.user_id]);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search), p=params.get("plan"), c=params.get("cycle");
    if(p==="professional"||p==="enterprise"||p==="custom")setPlan(p);
    if(c==="monthly"||c==="annual")setCycle(c);
  },[]);
  const query=useQuery({queryKey:key,queryFn:()=>apiGet<Response>("/api/enterprise/membership/requests"),enabled:allowed,retry:false});
  const complete=(message:string)=>{setNotice(message);setError("");void client.invalidateQueries({queryKey:key});};
  const failure=(e:Error)=>{setNotice("");setError(e.message);void client.invalidateQueries({queryKey:key});};
  const submit=useMutation({mutationFn:()=>apiPost("/api/enterprise/membership/requests",{plan,cycle}),onSuccess:()=>complete("Inquiry submitted for platform review."),onError:failure});
  const resolve=useMutation({mutationFn:({id,status}:{id:string;status:Exclude<InquiryStatus,"submitted">})=>apiPatch("/api/enterprise/membership/requests/"+encodeURIComponent(id),{status}),onSuccess:()=>complete("Inquiry status updated. No subscription or permissions changed."),onError:failure});
  const open=query.data?.items.find(r=>r.status==="submitted");
  const busy=submit.isPending||resolve.isPending||query.isFetching;
  return <AppShell title="Membership & access" subtitle="Manage proposed membership inquiries for your authorized organization.">
    {!allowed?<Callout tone="warning" title="Organization manager required">Ask your organization administrator to manage membership inquiries. Your current research permissions are unchanged.</Callout>:<>
    <section className="aurora-membership-hero"><div><span className="aurora-label"><CreditCard size={15}/> Commercial planning</span><h2>Build your research workspace.</h2><p>Choose a proposed plan and review cycle for {session.active_membership?.org_name??"your active organization"}. No payment or membership activation will occur.</p></div><div className="aurora-membership-hero-icon"><LockKeyhole size={44}/></div></section>
    <div className="aurora-membership-facts"><Card><ShieldCheck size={22}/><h3>Current access</h3><strong>Authorized research</strong><p>Existing role and MFA remain authoritative.</p></Card><Card><CreditCard size={22}/><h3>Billing</h3><strong>Not enabled</strong><p>No cards, charges, invoices or paid activation.</p></Card><Card><FileClock size={22}/><h3>Open inquiry</h3><strong>{query.isError?"Unavailable":query.isLoading?"Checking":open?"Awaiting review":"None"}</strong><p>One open request per organization.</p></Card></div>
    {notice&&<Callout tone="success" title="Updated">{notice}</Callout>}
    {error&&<Callout tone="danger" title="Could not complete request">{error}</Callout>}
    {query.isError&&<Callout tone="danger" title="Inquiry service unavailable">No status was assumed. Confirm the Enterprise API is running and retry.<Button onClick={()=>void query.refetch()} size="sm" variant="secondary">Retry</Button></Callout>}
    <div className="grid xl:grid-cols-[1fr_0.8fr] gap-5">
      <Card className="space-y-5"><div><h2 className="sp-workspace-title">New membership inquiry</h2><p className="text-sm" style={{color:"var(--fx-muted)"}}>Choose the proposed scope. Pricing requires a separate commercial quotation.</p></div>
        <div className="aurora-plan-options" role="group" aria-label="Select membership plan">{INQUIRY_PLANS.map(p=><button key={p.id} type="button" aria-pressed={plan===p.id} onClick={()=>{setPlan(p.id as InquiryPlan);setNotice("");setError("")}} className={plan===p.id?"selected":""}><div><strong>{p.name}</strong><small>{p.subtitle}</small></div>{plan===p.id?<CheckCircle2 size={19}/>:<span className="aurora-radio-dot"/>}</button>)}</div>
        <div><label className="mb-2 text-xs font-semibold block">Preferred review cycle</label><div className="sp-cycle aurora-cycle" role="group" aria-label="Preferred review cycle">{(["monthly","annual"] as const).map(v=><button type="button" key={v} aria-pressed={cycle===v} className={cycle===v?"active":""} onClick={()=>setCycle(v)}>{v==="monthly"?"Monthly":"Yearly"}</button>)}</div></div>
        <Button disabled={busy||!query.isSuccess||Boolean(open)} onClick={()=>submit.mutate()}>Submit inquiry <ArrowRight size={16}/></Button>
        {open&&<p className="text-xs" style={{color:"var(--fx-muted)"}}>Resolve or withdraw the open inquiry before creating another.</p>}
      </Card>
      <Card className="space-y-4"><h2 className="sp-workspace-title">What happens next</h2>{[{i:CalendarDays,t:"Submit a plan preference",d:"Your request is recorded against the active organization."},{i:FileClock,t:"Platform administrator review",d:"Reviewed means acknowledged for discussion, not paid activation."},{i:LockKeyhole,t:"Keep existing access",d:"Permissions, identity checks and SHADOW_ONLY model policy remain unchanged."}].map(s=><div className="aurora-next-step" key={s.t}><span><s.i size={19}/></span><div><h3>{s.t}</h3><p>{s.d}</p></div></div>)}<Link href="/pricing" className="sp-text-link">Explore proposed membership plans <ArrowRight size={15}/></Link></Card>
    </div>
    <Card className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="sp-workspace-title">Inquiry history</h2><Button size="sm" variant="secondary" disabled={query.isFetching} onClick={()=>void query.refetch()}>Refresh</Button></div>
      {query.isLoading?<Skeleton className="h-28"/>:query.isSuccess&&query.data.items.length===0?<div className="sp-empty">No membership inquiries have been submitted for this organization.</div>:<div className="overflow-x-auto"><table className="sp-data-table"><thead><tr><th>Plan</th><th>Cycle</th><th>Status</th><th>Submitted</th><th>Action</th></tr></thead><tbody>{query.data?.items.map(r=><tr key={r.inquiry_id}><td className="capitalize font-semibold">{r.plan}</td><td>{r.cycle==="annual"?"Yearly":"Monthly"}</td><td><Badge tone={r.status==="submitted"?"warning":r.status==="reviewed"?"success":"neutral"}>{statusLabel[r.status]}</Badge></td><td>{new Date(r.created_at_utc).toLocaleDateString()}</td><td>{r.status==="submitted"?<div className="flex flex-wrap gap-2">{query.data.can_review&&<><Button size="sm" variant="secondary" disabled={busy} onClick={()=>resolve.mutate({id:r.inquiry_id,status:"reviewed"})}>Review</Button><Button size="sm" variant="secondary" disabled={busy} onClick={()=>resolve.mutate({id:r.inquiry_id,status:"declined"})}>Decline</Button></>}<Button size="sm" variant="secondary" disabled={busy} onClick={()=>resolve.mutate({id:r.inquiry_id,status:"withdrawn"})}><XCircle size={14}/>Withdraw</Button></div>:"—"}</td></tr>)}</tbody></table></div>}
    </Card></>}
  </AppShell>
}
