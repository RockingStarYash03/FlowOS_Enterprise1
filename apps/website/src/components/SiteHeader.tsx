"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Film, Home, Menu, X } from "lucide-react";
import { BrandLogo, Button } from "@flowos/ui";
import { useAuth } from "@flowos/auth";
import { MEGA_MENUS } from "@/lib/site-pages";
import { ThemeToggle } from "./ThemeToggle";

const directLinks = [
  {href:"/", label:"Home", icon:Home},
  {href:"/films", label:"Product films", icon:Film},
  {href:"/pricing", label:"Pricing"},
  {href:"/docs", label:"Docs"},
  {href:"/status", label:"Status"},
];

export function SiteHeader() {
  const pathname = usePathname();
  const { session } = useAuth();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef=useRef<HTMLElement>(null);
  const triggerRefs=useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileTrigger=useRef<HTMLButtonElement>(null);
  const authenticated=session.authenticated && session.required_step === "ready";
  const close=()=>{setOpenMenu(null);setMobileOpen(false)};
  const navigateHome=()=>{close();if(pathname==="/")window.scrollTo({top:0,behavior:"auto"})};
  const selected=MEGA_MENUS.find(m=>m.id===openMenu);

  useEffect(()=>{setOpenMenu(null);setMobileOpen(false)},[pathname]);
  useEffect(()=>{
    const outside=(e:PointerEvent)=>{if(!headerRef.current?.contains(e.target as Node)) close()};
    const keyboard=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){
        if(openMenu) triggerRefs.current[openMenu]?.focus();
        else if(mobileOpen) mobileTrigger.current?.focus();
        close();
      }
    };
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",keyboard);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",keyboard)};
  },[openMenu,mobileOpen]);

  const navLink=(item:typeof directLinks[number])=>{
    const Icon=item.icon; const active=pathname===item.href;
    return <Link key={item.href} href={item.href} onClick={item.href==="/"?navigateHome:close} aria-current={active?"page":undefined} className={"aurora-header-link "+(active?"is-current":"")}>{Icon&&<Icon size={15}/>}<span>{item.label}</span></Link>
  };

  return (
    <header ref={headerRef} className="sp-site-header aurora-header sticky top-0 z-40" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpenMenu(null)}}>
      <div className="aurora-header-inner">
        <Link href="/" onClick={navigateHome} className="fx-focus-ring aurora-header-brand" aria-label="FlowOS Enterprise home"><BrandLogo/></Link>
        <nav className="aurora-header-nav" aria-label="Primary">
          {navLink(directLinks[0])}
          {MEGA_MENUS.map(menu=>{
            const isOpen=openMenu===menu.id;
            const active=menu.columns.some(col=>col.links.some(link=>pathname===link.href))&&!directLinks.some(link=>link.href===pathname);
            return <div className="aurora-header-menu-slot" key={menu.id}>
              <button ref={el=>{triggerRefs.current[menu.id]=el}} type="button" onClick={()=>setOpenMenu(isOpen?null:menu.id)} aria-expanded={isOpen} aria-controls={isOpen?"aurora-mega-panel":undefined} className={"aurora-header-link "+((isOpen||active)?"is-current":"")}>
                {menu.label}<ChevronDown size={15} className={isOpen?"aurora-chevron-open":""}/>
              </button>
            </div>
          })}
          {directLinks.slice(1).map(navLink)}
        </nav>
        <div className="aurora-header-actions">
          <ThemeToggle/>
          {authenticated?<Link href="/app" className="aurora-header-primary" onClick={close}>Open Workspace <ArrowUpRight size={15}/></Link>:<>
            <Link href="/auth/signin" className="aurora-header-signin" onClick={close}>Sign in</Link>
            <Link href="/request-demo" className="aurora-header-demo" onClick={close}>Request demo</Link>
            <Link href="/auth/signup" className="aurora-header-primary" onClick={close}>Get Started <ArrowUpRight size={15}/></Link>
          </>}
        </div>
        <div className="aurora-header-mobile">
          <ThemeToggle/>
          <button ref={mobileTrigger} type="button" onClick={()=>{setMobileOpen(!mobileOpen);setOpenMenu(null)}} aria-controls="aurora-mobile-nav" aria-expanded={mobileOpen} aria-label={mobileOpen?"Close navigation menu":"Open navigation menu"} className="aurora-mobile-trigger fx-focus-ring">{mobileOpen?<X size={21}/>:<Menu size={21}/>}</button>
        </div>
      </div>
      {selected&&<div id="aurora-mega-panel" className="aurora-mega-panel">
        <div className="aurora-mega-inner">
          {selected.columns.map(col=><div key={col.heading} className="aurora-mega-column"><h2>{col.heading}</h2>{col.links.map(lk=><Link key={lk.href} href={lk.href} onClick={close} aria-current={pathname===lk.href?"page":undefined}><div><strong>{lk.title}</strong><p>{lk.description}</p></div><ArrowUpRight size={16}/></Link>)}</div>)}
          <aside className="aurora-mega-feature"><div><Film size={27}/><h2>Meet FlowOS in 60 seconds.</h2><p>See the platform in action and explore the services behind the research workspace.</p></div><Link href="/films" onClick={close}>Watch the films <ArrowUpRight size={16}/></Link></aside>
        </div>
      </div>}
      {mobileOpen&&<nav id="aurora-mobile-nav" className="aurora-mobile-nav" aria-label="Mobile primary">
        <div className="aurora-mobile-direct">{directLinks.map(navLink)}</div>
        {MEGA_MENUS.map(m=><details key={m.id}><summary>{m.label}<ChevronDown size={17}/></summary>{m.columns.flatMap(c=>c.links).map(lk=><Link key={lk.href} href={lk.href} onClick={close}>{lk.title}<ArrowUpRight size={14}/></Link>)}</details>)}
        <div className="aurora-mobile-actions">{authenticated?<Link href="/app" onClick={close}><Button className="w-full">Open Workspace</Button></Link>:<><Link href="/auth/signin" onClick={close}><Button variant="secondary" className="w-full">Sign in</Button></Link><Link href="/auth/signup" onClick={close}><Button className="w-full">Get Started</Button></Link></>}<Link href="/request-demo" className="aurora-header-demo" onClick={close}>Request a demo</Link></div>
      </nav>}
    </header>
  );
}
