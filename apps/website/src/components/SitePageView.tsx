import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronRight, Database, FileText, FlaskConical, Layers, ShieldCheck } from "lucide-react";
import { Callout } from "@flowos/ui";
import type { SitePageSpec } from "@/lib/site-pages";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
const articleCategories=["Legal","Documentation","Developers","Support","Releases","Resources","Company"];
export function SitePageView({spec}:{spec:SitePageSpec}){
  const tone="sp-tone-"+(spec.accent==="aqua"?"mint":spec.accent);
  const article=articleCategories.includes(spec.category);
  const research=spec.category==="Research Book"||spec.category==="Research";
  const Icon=research?FlaskConical:spec.category==="Trust"||spec.category==="Governance"?ShieldCheck:spec.category==="Platform"?Layers:article?FileText:Database;
  return <div className="sp-marketing"><SiteHeader/><main id="main-content">
    <section className={"sp-subhero "+tone+(article?" sp-subhero-article":"")}>
      <div className="sp-wrap">
        <nav aria-label="Breadcrumb" className="sp-breadcrumb"><Link href="/">Home</Link><ChevronRight size={12}/>{spec.category}</nav>
        <div className="sp-subhero-grid"><div><span className="sp-kicker">{spec.category}</span><h1>{spec.title}</h1><p>{spec.subtitle}</p><div className="sp-actions">{spec.primaryCta&&<Link className="sp-btn sp-btn-primary" href={spec.primaryCta.href}>{spec.primaryCta.label}<ArrowRight size={17}/></Link>}{spec.secondaryCta&&<Link className="sp-btn sp-btn-secondary" href={spec.secondaryCta.href}>{spec.secondaryCta.label}</Link>}</div></div>
        {!article&&<div className="sp-subhero-art" aria-hidden="true"><div className="sp-subhero-ring"/><div className="sp-subhero-emblem"><Icon size={66}/></div><div className="sp-subhero-art-label">{spec.badge}</div></div>}</div>
        {!!spec.facts?.length&&<div className="sp-facts">{spec.facts.map(f=><div key={f.label}><span>{f.label}</span><strong>{f.value}</strong><small>{f.note}</small></div>)}</div>}
      </div>
    </section>
    <div className={"sp-wrap sp-section "+(article?"sp-article-layout":research?"sp-research-layout":"sp-content-layout")}>
      {(article||research)&&<aside className="sp-article-nav"><h2>On this page</h2>{spec.sections.map((sec,i)=><a href={"#section-"+i} key={sec.heading}>{sec.heading}</a>)}<Link href="/docs">Product documentation <ArrowRight size={14}/></Link></aside>}
      <div className="sp-page-body">{spec.callout&&<Callout tone={spec.callout.tone??"info"} title={spec.callout.title}>{spec.callout.text}</Callout>}
        <div className={article||research?"sp-article-sections":"sp-section-cards"}>{spec.sections.map((sec,i)=><section id={"section-"+i} key={sec.heading} className={"sp-detail-section "+(sec.accent==="aqua"?"sp-tone-mint":sec.accent==="violet"?"sp-tone-violet":tone)}><h2>{sec.heading}</h2><p>{sec.body}</p>{sec.bullets&&<ul className="sp-check-list">{sec.bullets.map(b=><li key={b}><CheckCircle2 size={17}/><span>{b}</span></li>)}</ul>}</section>)}</div>
      </div>
    </div>
    <section className="sp-wrap sp-bottom-wrap"><div className="sp-final"><div><h2>Explore the FlowOS workspace.</h2><p>Access requires verified identity, MFA and approved research permissions.</p></div><div className="sp-actions"><Link href="/pricing" className="sp-btn sp-btn-white">Membership options <ArrowRight size={17}/></Link><Link href="/request-demo" className="sp-btn sp-btn-outline-white">Request a demo</Link></div></div></section>
  </main><SiteFooter/></div>
}
