"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleHelp } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

import { MEMBERSHIP_PLANS as plans } from "@/lib/membership";
import { useAuth } from "@flowos/auth";
export default function PricingPage(){
  const {session} = useAuth();
  const [cycle,setCycle]=useState<"monthly"|"annual">("monthly");
  const manager=session.required_step==="ready" && session.permissions.includes("org:manage");
  return <div className="sp-marketing"><SiteHeader/><main id="main-content"><section className="sp-pricing-hero"><div className="sp-wrap"><span className="sp-kicker">FlowOS membership</span><h1>Find the right workspace<br/>for your research.</h1><p>Planned membership options for individuals, teams and institutions. Compare the proposed scope and request access or a custom quotation.</p>{manager && <Link className="sp-btn sp-btn-secondary mb-6" href="/app/membership">Manage organization inquiries <ArrowRight size={16}/></Link>}<div className="sp-cycle" role="group" aria-label="Billing interval">{(["monthly","annual"] as const).map(v=><button key={v} aria-pressed={cycle===v} onClick={()=>setCycle(v)} type="button" className={cycle===v?"active":""}>{v==="monthly"?"Monthly":"Yearly"}</button>)}</div></div></section>
  <section className="sp-wrap sp-pricing-cards">{plans.map(p=><article key={p.id} className={"sp-price-card sp-tone-"+p.tone}><div className="sp-price-head"><h2>{p.name}</h2><p>{p.subtitle}</p></div><div className="sp-price-amount"><strong>{p.price}</strong><small>{p.id==="free"?"Approval required":p.id==="custom"?"Tailored agreement":cycle==="monthly"?"Proposed monthly membership":"Proposed yearly membership"}</small></div><Link href={p.id==="free"?(session.required_step==="ready"?"/app":"/auth/signup"):(manager?"/app/membership?plan=":"/request-demo?plan=")+p.id+"&cycle="+cycle} className={"sp-btn "+(p.id==="professional"?"sp-btn-primary":"sp-btn-secondary")}>{p.action}<ArrowRight size={16}/></Link><ul className="sp-check-list">{p.items.map(item=><li key={item}><CheckCircle2 size={18}/>{item}</li>)}</ul></article>)}</section>
  <section className="sp-wrap sp-section"><div className="sp-section-head"><div><span className="sp-kicker">Compare proposed scope</span><h2>Find the right starting point.</h2></div><p>Features reflect a planning framework, not currently activated paid entitlements.</p></div><div className="aurora-comparison-wrap" tabIndex={0} role="region" aria-label="Membership scope comparison"><table className="aurora-comparison"><thead><tr><th scope="col">Scope</th>{plans.map(p=><th scope="col" key={p.id}>{p.name}</th>)}</tr></thead><tbody>{[
  ["Public resources","Available","Available","Available","Available"],
  ["Research access","Approval required","Approval required","Approval required","Approval required"],
  ["Planned focus","Exploration","Individual research","Organization workflows","Institutional integration"],
  ["Proposed review cycle","Not applicable",cycle==="annual"?"Yearly":"Monthly",cycle==="annual"?"Yearly":"Monthly","Tailored"],
  ["Local plan inquiry","Signup / request demo","Org admin inquiry","Org admin inquiry","Org admin inquiry"],
  ["Paid activation","Not enabled","Not enabled","Not enabled","Not enabled"],
].map(row=><tr key={row[0]}><th scope="row">{row[0]}</th>{row.slice(1).map((value,i)=><td key={i}>{value}</td>)}</tr>)}</tbody></table></div>
  <div className="sp-notice mt-8"><CircleHelp size={24}/><div><h2>Research access is not a subscription purchase.</h2><p>Organization administrators can submit a local membership inquiry after signing in. Pricing, commercial entitlements, payment processing and billing are not active. All accounts require authorization. No payment, license activation, live trading or production access is offered here.</p></div></div><div className="sp-section-head sp-faq-head"><div><span className="sp-kicker">Membership questions</span><h2>Before you get started.</h2></div></div><div className="sp-faq-list">{[{q:"When will subscription billing be activated?",a:"Only after commercial pricing, payment processing, security review and deployment approvals are complete."},{q:"Does an account automatically unlock the dashboard?",a:"No. Email verification, MFA and an approved organization membership are required before protected research access."},{q:"Can FlowOS execute trades?",a:"No. This release is research-only; production eligibility and trading execution are disabled."},{q:"Can an organization request a tailored walkthrough?",a:"Yes. Request a demo to record your organization's requirements in the local environment."}].map(x=><details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}</div></section>
  </main><SiteFooter/></div>;
}
