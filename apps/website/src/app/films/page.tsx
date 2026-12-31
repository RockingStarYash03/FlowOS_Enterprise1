import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductFilms } from "@/components/ProductFilms";

export const metadata:Metadata={title:"Product films | FlowOS Enterprise",description:"Two one-minute FlowOS films covering quantitative intelligence, machine learning and enterprise research governance."};
export default function FilmsPage(){
  return <div className="sp-marketing aurora-site"><SiteHeader/><main id="main-content">
    <section className="aurora-films-title"><div className="aurora-container"><span className="aurora-overline">FlowOS product films</span><h1>See research differently.</h1><p>Discover the capabilities and safeguards of FlowOS Enterprise through two one-minute films, made for researchers, engineering leaders and stakeholders.</p></div></section>
    <ProductFilms standalone/>
    <section className="aurora-container aurora-final"><div><h2>See it in your own context.</h2><p>Request a guided demonstration of the local research environment.</p></div><Link className="aurora-button aurora-button-light" href="/request-demo">Request a demo <ArrowRight size={17}/></Link></section>
  </main><SiteFooter/></div>
}
