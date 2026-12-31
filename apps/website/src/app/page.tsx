import Link from "next/link";
import { ArrowRight, CheckCircle2, Database, Lock, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CapabilityShowcase, ProductPreview, ResearchBooks, ResearchWorkflow } from "@/components/SpectrumMarketing";

export default function HomePage() {
  return (
    <div className="sp-marketing">
      <SiteHeader/>
      <main id="main-content">
        <section className="sp-hero">
          <div className="sp-wrap sp-hero-inner">
            <div className="sp-hero-copy">
              <div className="sp-eyebrow"><span className="sp-dot"/> Enterprise research intelligence</div>
              <h1>Intelligence, research and trust<span className="sp-gradient-text">. In one system.</span></h1>
              <p>Bring machine learning research, quantitative analytics, model governance and data intelligence together in a secure, unified workspace.</p>
              <div className="sp-actions"><Link href="/auth/signup" className="sp-btn sp-btn-primary">Get Started <ArrowRight size={18}/></Link><Link href="/request-demo" className="sp-btn sp-btn-secondary">Request a demo</Link></div>
              <div className="sp-hero-trust"><span><Lock size={15}/> Mandatory MFA</span><span><ShieldCheck size={15}/> Governed access</span><span><Database size={15}/> Read-only research</span></div>
            </div>
            <ProductPreview/>
          </div>
          <div className="sp-wrap sp-scope"><div><span className="sp-dot"/> Local research release</div><span>Growth · Value · Russell 2000</span><span>SHADOW_ONLY</span><Link href="/methodology">Research methodology <ArrowRight size={15}/></Link></div>
        </section>
        <section className="sp-section sp-wrap">
          <div className="sp-section-head"><div><span className="sp-kicker">The platform</span><h2>From data to evidence.<br/>From evidence to insight.</h2></div><p>A connected research environment for the people who build, evaluate and govern quantitative machine learning systems.</p></div>
          <CapabilityShowcase/>
        </section>
        <section className="sp-section sp-research-strip"><div className="sp-wrap">
          <div className="sp-section-head"><div><span className="sp-kicker">Research intelligence</span><h2>Three books. One rigorous framework.</h2></div><Link href="/quantitative-research" className="sp-text-link">Explore quantitative research <ArrowRight size={17}/></Link></div>
          <ResearchBooks/>
          <p className="sp-note">Book illustrations are conceptual, not price charts or performance claims. Research outputs are not independently certified for live trading.</p>
        </div></section>
        <section className="sp-section sp-wrap">
          <div className="sp-split">
            <div className="sp-trust-visual"><div className="sp-trust-orbit"/><div className="sp-trust-core"><ShieldCheck size={55}/><span>Verified access</span></div>{["Identity","MFA","Permissions","Evidence"].map((label,i)=><div key={label} className={"sp-trust-node sp-node-"+i}><CheckCircle2 size={18}/>{label}</div>)}</div>
            <div className="sp-split-copy"><span className="sp-kicker">Security & governance</span><h2>Trust is part of the architecture.</h2><p>Research access is controlled by verified identity, multi-factor authentication and organization permissions. Production trading remains disabled by design.</p><ul className="sp-check-list"><li><CheckCircle2/> Server-enforced research governance</li><li><CheckCircle2/> Organization-aware authorization</li><li><CheckCircle2/> Versioned artifacts and audit evidence</li></ul><Link href="/security" className="sp-btn sp-btn-secondary">Explore security <ArrowRight size={16}/></Link></div>
          </div>
        </section>
        <section className="sp-section sp-process"><div className="sp-wrap"><div className="sp-section-head"><div><span className="sp-kicker">Research workflow</span><h2>Built for disciplined decisions.</h2></div><p>Every stage keeps permissions, provenance and research limitations visible.</p></div><ResearchWorkflow/></div></section>
        <section className="sp-section sp-wrap"><div className="sp-plan-promo"><div><span className="sp-kicker">Membership</span><h2>Start with research.<br/>Scale with your team.</h2><p>Explore planned individual, professional and institutional membership options. Paid subscriptions are not active in this local research release.</p><Link href="/pricing" className="sp-btn sp-btn-primary">Explore membership plans <ArrowRight size={17}/></Link></div><div className="sp-plan-stack"><div><span>Free</span><small>Research access request</small></div><div><span>Professional</span><small>Individual research workspace</small></div><div><span>Enterprise</span><small>Organization & team workflows</small></div><div><span>Custom</span><small>Institutional requirements</small></div></div></div></section>
        <section className="sp-section sp-wrap sp-resource-block"><div><span className="sp-kicker">Resources</span><h2>Understand the platform in detail.</h2></div><div className="sp-resource-grid">{[{h:"/docs",t:"Product documentation",d:"Get oriented with research and workspace workflows."},{h:"/developers/api",t:"Developer API",d:"Explore the protected integration architecture."},{h:"/releases",t:"Release notes",d:"Review evidence and research release limitations."}].map(x=><Link href={x.h} key={x.h}><h3>{x.t} <ArrowRight size={18}/></h3><p>{x.d}</p></Link>)}</div></section>
        <section className="sp-wrap sp-bottom-wrap"><div className="sp-final"><div><h2>Bring your research into focus.</h2><p>Experience FlowOS in its authorized research environment.</p></div><div className="sp-actions"><Link href="/auth/signup" className="sp-btn sp-btn-white">Get Started <ArrowRight size={17}/></Link><Link href="/request-demo" className="sp-btn sp-btn-outline-white">Request a demo</Link></div></div></section>
      </main>
      <SiteFooter/>
    </div>
  );
}
