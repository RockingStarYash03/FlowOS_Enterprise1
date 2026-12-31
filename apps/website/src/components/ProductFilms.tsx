"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Download, Film, Play } from "lucide-react";
import films from "@/lib/product-films.json";

type ProductFilm=(typeof films)[number];

function FilmCard({film,onPlay}:{film:ProductFilm;onPlay:(el:HTMLVideoElement)=>void}) {
  const video=useRef<HTMLVideoElement>(null);
  const [started,setStarted]=useState(false);
  const [error,setError]=useState(false);
  const start=()=>{
    if(!video.current)return;
    setStarted(true);
    setError(false);
    void video.current.play().catch(()=>setError(true));
  };
  return <article className="aurora-film-card">
    <div className="aurora-film-player">
      <video ref={video} controls={started} playsInline preload="none" poster={"/films/"+film.id+".webp"} aria-label={film.title+" — one minute product video"} onPlay={e=>{setStarted(true);onPlay(e.currentTarget)}} onError={()=>setError(true)}>
        <source src={"/films/"+film.id+".mp4"} type="video/mp4"/>
        Your browser cannot play this video. The full transcript is available below.
      </video>
      {!started&&<button type="button" className="aurora-film-play" onClick={start} aria-label={"Play "+film.title}><span><Play size={28} fill="currentColor"/></span></button>}
    </div>
    {error&&<p role="status" className="aurora-film-errors">Playback unavailable. Try downloading the film or reading its transcript below.</p>}
    <div className="aurora-film-meta">
      <div className="aurora-film-time"><span><Film size={15}/>{film.category}</span><span><Clock3 size={14}/> 1:00</span></div>
      <h3>{film.title}</h3><p>{film.description}</p>
      <div className="aurora-film-links">
        <Link href={film.href}>{film.linkLabel}<ArrowRight size={15}/></Link>
        <a href={"/films/"+film.id+".mp4"} download><Download size={15}/> Download</a>
        <details><summary>Read film transcript</summary><ol>{film.scenes.map((s,i)=><li key={s.title}><strong>{i===0?"0:00":"0:"+i*10} — {s.title}</strong> {s.body} {s.labels.join(" · ")}.</li>)}</ol></details>
      </div>
    </div>
  </article>
}

export function ProductFilms({standalone=false}:{standalone?:boolean}) {
  const playing=useRef<HTMLVideoElement|null>(null);
  return <section id="product-films" className={"aurora-section "+(standalone?"":"aurora-film-section")}>
    <div className="aurora-container">
      {!standalone&&<div className="aurora-section-head"><div><span className="aurora-overline">Product films</span><h2>Meet FlowOS.<br/><span className="sp-gradient-text">Two stories. Two minutes.</span></h2></div><p>Get a clear look at our services and the engineering behind the platform — in two short product films.</p></div>}
      <div className="aurora-film-grid">{films.map(f=><FilmCard key={f.id} film={f} onPlay={el=>{if(playing.current!==el)playing.current?.pause();playing.current=el}}/>)}</div>
      <p className="aurora-disclosure">Product visualizations are explanatory, not live research results. FlowOS is a local research release; independent validation is pending and trading execution is disabled.</p>
    </div>
  </section>
}
