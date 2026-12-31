"use client";
import {useMemo,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Database, FileText, RefreshCw, ShieldCheck} from "lucide-react";
import {Badge, Button, Callout, Card, Input, Skeleton} from "@flowos/ui";
import {apiGet} from "@flowos/api-client";
import {useAuth} from "@flowos/auth";
import {AppShell} from "@/components/AppShell";
import {JsonInspector} from "@/components/JsonInspector";

type Row=Record<string,unknown>;
const records=(payload:Row|undefined, keys:string[]):Row[]=>{
  for(const key of keys){const a=payload?.[key];if(Array.isArray(a))return a.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)) as Row[];}
  return [];
};
const text=(x:unknown)=>typeof x==="string"||typeof x==="number"?String(x):typeof x==="boolean"?String(x):"—";
export default function DataIntelligencePage(){
  const {session}=useAuth(); const enabled=session.required_step==="ready"&&session.permissions.includes("data:read");
  const datasets=useQuery({queryKey:["data-catalog",session.active_org_id],queryFn:()=>apiGet<Row>("/api/enterprise/v4/datasets"),enabled});
  const quality=useQuery({queryKey:["data-quality",session.active_org_id],queryFn:()=>apiGet<Row>("/api/enterprise/v4/data-quality"),enabled});
  const pit=useQuery({queryKey:["data-pit",session.active_org_id],queryFn:()=>apiGet<Row>("/api/enterprise/v4/ops/pit-readiness"),enabled});
  const [search,setSearch]=useState(""); const [selected,setSelected]=useState<Row|null>(null);
  const rows=useMemo(()=>records(datasets.data,["items","datasets"]),[datasets.data]);
  const filtered=rows.filter(r=>[r.dataset_id,r.name,r.dataset_version,r.classification].some(x=>text(x).toLowerCase().includes(search.toLowerCase())));
  return <AppShell title="Data Intelligence" subtitle="Explore source provenance, dataset coverage and point-in-time readiness.">
    {!enabled?<Callout tone="warning" title="Restricted workspace">Your current organization role does not grant data intelligence access.</Callout>:<>
    <div className="sp-workspace-hero"><div><span className="sp-kicker">Data catalog</span><h2>Know where your research comes from.</h2><p>Read-only provenance, quality evidence and external acquisition blockers.</p></div><Button variant="secondary" onClick={()=>{void datasets.refetch();void quality.refetch();void pit.refetch()}}><RefreshCw size={16}/>Refresh evidence</Button></div>
    <div className="grid gap-4 sm:grid-cols-3">{[{label:"Registered datasets",v:datasets.isSuccess?rows.length:"—",icon:Database,t:"blue"},{label:"Quality evidence",v:quality.isSuccess?"Available":quality.isError?"Unavailable":"Pending",icon:FileText,t:"violet"},{label:"PIT certified",v:"No",icon:ShieldCheck,t:"mint"}].map(m=><div key={m.label} className={"sp-metric sp-tone-"+m.t}><span className="sp-feature-icon"><m.icon size={21}/></span><small>{m.label}</small><strong>{m.v}</strong></div>)}</div>
    {(datasets.isError||quality.isError||pit.isError)&&<Callout tone="warning" title="Some evidence is unavailable">The V4 research service or required scope is unavailable. Unavailable values are not treated as zero.</Callout>}
    <Card className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="sp-workspace-title">Dataset catalog</h2><div className="w-full sm:w-72"><Input aria-label="Search datasets" placeholder="Search dataset, version or classification" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
    {datasets.isLoading?<Skeleton className="h-44"/>:datasets.isError?<p className="sp-empty">Connect the authorized research backend to inspect registered datasets.</p>:<div className="overflow-x-auto"><table className="sp-data-table"><thead><tr><th>Dataset</th><th>Version</th><th>Classification</th><th>Point-in-time</th><th>Details</th></tr></thead><tbody>{filtered.length===0?<tr><td colSpan={5}>No matching dataset records.</td></tr>:filtered.map((r,i)=><tr key={text(r.dataset_id)+"-"+i}><td>{text(r.dataset_id??r.name)}</td><td>{text(r.dataset_version??r.version)}</td><td>{text(r.classification??r.dataset_classification)}</td><td><Badge tone={r.pit_certified===true?"success":"neutral"}>{r.pit_certified===false?"Not certified":text(r.pit_certified)}</Badge></td><td><Button size="sm" variant="secondary" onClick={()=>setSelected(r)}>Inspect</Button></td></tr>)}</tbody></table></div>}
    </Card>
    {selected&&<div><div className="flex items-center justify-between"><h3 className="sp-workspace-title">Selected dataset evidence</h3><Button variant="ghost" size="sm" onClick={()=>setSelected(null)}>Close</Button></div><JsonInspector title={text(selected.dataset_id??selected.name)} data={selected}/></div>}
    <div className="grid gap-4 lg:grid-cols-2"><JsonInspector title="Data quality evidence" data={quality.data??null}/><JsonInspector title="Point-in-time acquisition readiness" data={pit.data??null}/></div>
    </>}
  </AppShell>
}
