import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, CheckCircle2, Database, FlaskConical, LockKeyhole, ShieldCheck, Workflow, UsersRound, ArrowDown } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ResearchBooks, ResearchWorkflow } from "@/components/SpectrumMarketing";
import { ArchitectureFlow, AuroraProductExplorer, AuroraRoles } from "@/components/AuroraShowcase";
import { ProductFilms } from "@/components/ProductFilms";
import { ClientWorkflow, ClientEvaluation } from "@/components/ClientDiscovery";

export default function HomePage() {
  return <div className="sp-marketing aurora-site">
    <SiteHeader/>
    <main id="main-content">
      <section className="aurora-hero">
        <div className="aurora-container aurora-hero-grid">
          <div className="aurora-hero-copy">
            <div className="aurora-eyebrow"><span className="aurora-pulse"/> Quantitative intelligence for research teams</div>
            <h1>Intelligence, <br/>research and trust.<br/><span>All in FlowOS.</span></h1>
            <p>Unify machine learning, quantitative research and model governance in one secure enterprise workspace. Built for the people behind rigorous research.</p>
            <div className="aurora-actions"><Link href="/auth/signup" className="aurora-button aurora-button-primary">Get Started <ArrowRight size={19}/></Link><Link href="/request-demo" className="aurora-button aurora-button-outline">Request a demo <ArrowUpRight size={18}/></Link></div>
            <div className="aurora-hero-trust"><span><LockKeyhole size={15}/> Mandatory MFA</span><span><ShieldCheck size={16}/> Research-only governance</span></div>
          </div>
          <div className="aurora-hero-art">
            <Image src="/brand/spectrum-architecture.webp" alt="" fill priority sizes="(max-width: 850px) 100vw, 53vw" className="aurora-hero-image"/>
            <div className="aurora-art-caption"><span className="aurora-art-mark"><Workflow size={24}/></span><div><strong>One connected platform</strong><small>Data · Models · Evidence · Governance</small></div><ArrowUpRight size={18}/></div>
            <div className="aurora-art-status"><ShieldCheck size={16}/><span>SHADOW_ONLY</span></div>
          </div>
        </div>
        <div className="aurora-container aurora-scope"><div><span className="aurora-pulse"/> Local research release</div><div>Growth <i/> Value <i/> Russell 2000</div><Link href="#platform-explorer">Discover the platform <ArrowDown size={15}/></Link></div>
      </section>
      <section className="aurora-summary aurora-container" aria-label="Platform capabilities">
        {[{i:FlaskConical,t:"Machine learning",d:"Verified artifact research",h:"/ml-intelligence"},{i:Database,t:"Data intelligence",d:"Provenance and feature lineage",h:"/data-intelligence"},{i:ShieldCheck,t:"Governance",d:"Evidence and authorization",h:"/model-governance"},{i:UsersRound,t:"Enterprise",d:"Organization workspaces",h:"/enterprise-solutions"}].map((x,i)=><Link key={x.h} href={x.h} data-tone={["blue","purple","green","cyan"][i]}><span className="aurora-summary-icon"><x.i size={24}/></span><span><strong>{x.t}</strong><small>{x.d}</small></span><ArrowUpRight size={18}/></Link>)}
      </section>
      <ProductFilms/>
      <section id="platform-explorer" className="aurora-section aurora-container">
        <div className="aurora-section-head"><div><span className="aurora-overline">Platform</span><h2>Powerful research.<br/><span className="sp-gradient-text">One connected workspace.</span></h2></div><p>Move from datasets to research evidence with protected access across the full model lifecycle. Explore the actual workspaces before requesting access.</p></div>
        <AuroraProductExplorer/>
      </section>
      <ClientWorkflow/>
      <section className="aurora-section aurora-research"><div className="aurora-container"><div className="aurora-section-head"><div><span className="aurora-overline">Research books</span><h2>Three universes.<br/>One disciplined framework.</h2></div><div><p>Explore book-specific evidence, not promises of future returns.</p><Link href="/methodology" className="sp-text-link">View methodology <ArrowRight size={16}/></Link></div></div><ResearchBooks/><p className="aurora-disclosure">Book visuals are conceptual illustrations, not prices or investment-performance charts.</p></div></section>
      <section className="aurora-section aurora-container"><div className="aurora-section-head"><div><span className="aurora-overline">Solutions</span><h2>Built for every research role.</h2></div><p>Give each team a focused workspace, with organization-level access and clear governance boundaries.</p></div><AuroraRoles/></section>
      <section className="aurora-architecture"><div className="aurora-container aurora-architecture-inner">
        <div><span className="aurora-overline">Architecture & security</span><h2>Trust begins at the boundary.</h2><p>The system separates the website, identity layer, application services and V4 research engine. No direct browser access to ML credentials; no trading routes.</p><ul><li><CheckCircle2 size={20}/> Multi-factor identity and organization authorization</li><li><CheckCircle2 size={20}/> Research artifact and evidence controls</li><li><CheckCircle2 size={20}/> Explicit validation and release limitations</li></ul><Link href="/architecture" className="aurora-button aurora-button-light">Explore system architecture <ArrowRight size={18}/></Link></div>
        <ArchitectureFlow/>
      </div></section>
      <section className="aurora-section aurora-container"><div className="aurora-section-head"><div><span className="aurora-overline">Getting started</span><h2>From your first login to research.</h2></div><p>Verified identity and organization approval are part of the experience, not optional extras.</p></div><ResearchWorkflow/></section>
      <section className="aurora-container aurora-membership-promo"><div><span className="aurora-overline">Membership</span><h2>Start with research.<br/>Grow with your organization.</h2><p>Explore proposed monthly and yearly plans. Organization administrators can submit a tracked inquiry. Billing and paid entitlements are not enabled.</p><Link href="/pricing" className="aurora-button aurora-button-primary">Compare membership plans <ArrowRight size={18}/></Link></div><div className="aurora-plan-promo-grid">{[{t:"Free",d:"Platform exploration",c:"blue"},{t:"Professional",d:"Individual research",c:"purple"},{t:"Enterprise",d:"Team requirements",c:"green"},{t:"Custom",d:"Institutional integration",c:"cyan"}].map(p=><div key={p.t} data-tone={p.c}><span/><h3>{p.t}</h3><p>{p.d}</p></div>)}</div></section>
      <section className="aurora-section aurora-container"><div className="aurora-section-head"><div><span className="aurora-overline">Resources</span><h2>Research with context.</h2></div><Link href="/resources" className="sp-text-link">All resources <ArrowRight size={17}/></Link></div><div className="aurora-resources">{[{t:"Product documentation",d:"Guides for the research workspace and identity lifecycle.",h:"/docs"},{t:"Developer API",d:"Contracts, access scope and integration guidance.",h:"/developers/api"},{t:"Research release notes",d:"Verified findings, limitations and changes.",h:"/releases"}].map(x=><Link key={x.h} href={x.h}><h3>{x.t}<ArrowUpRight size={20}/></h3><p>{x.d}</p></Link>)}</div></section>
      <ClientEvaluation/>
      <section className="aurora-container aurora-final"><div><h2>Bring your research into focus.</h2><p>Experience the authorized FlowOS research environment.</p></div><div className="aurora-actions"><Link href="/auth/signup" className="aurora-button aurora-button-light">Get Started <ArrowRight size={17}/></Link><Link href="/request-demo" className="aurora-button aurora-button-outline-light">Request a demo</Link></div></section>
    </main>
    <SiteFooter/>
  </div>
}
