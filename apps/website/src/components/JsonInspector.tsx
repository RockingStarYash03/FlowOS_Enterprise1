"use client";
import React from "react";
import {Card} from "@flowos/ui";

const friendly=(key:string)=>key.replace(/_/g," ").replace(/^./,c=>c.toUpperCase());
const scalar=(v:unknown)=>v===null?"Not available":typeof v==="boolean"?(v?"Yes":"No"):typeof v==="string"||typeof v==="number"?String(v):null;
export function JsonInspector({title,data}:{title:string;data:unknown}){
  const fields=typeof data==="object"&&data!==null&&!Array.isArray(data)?Object.entries(data as Record<string,unknown>).filter(([,v])=>scalar(v)!==null).slice(0,10):[];
  const collections=typeof data==="object"&&data!==null&&!Array.isArray(data)?Object.entries(data as Record<string,unknown>).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,(v as unknown[]).length] as const):[];
  const empty=data==null||typeof data==="object"&&Object.keys(data as object).length===0;
  return <Card className="sp-inspector">
    <h3 className="sp-workspace-title">{title}</h3>
    {empty?<p className="sp-empty">Evidence is unavailable or has not been loaded.</p>:<>
    {(fields.length>0||collections.length>0)&&<dl className="sp-inspector-grid">{fields.map(([key,value])=><div key={key}><dt>{friendly(key)}</dt><dd>{scalar(value)}</dd></div>)}{collections.map(([key,count])=><div key={key}><dt>{friendly(key)}</dt><dd>{count} records</dd></div>)}</dl>}
    <details className="sp-raw-evidence"><summary>View source evidence</summary><pre>{JSON.stringify(data,null,2)}</pre></details>
    </>}
  </Card>;
}
