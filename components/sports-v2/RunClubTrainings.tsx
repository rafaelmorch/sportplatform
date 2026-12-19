"use client";
import { useEffect, useMemo, useState } from "react";
import { Activity, ChevronDown, Share2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import RunClubMetrics from "@/components/sports-v2/RunClubMetrics";

export type Workout={id:string; name:string|null; sport_type:string|null; start_date:string|null; distance_m:number|null; moving_time_s:number|null; elev_gain_m:number|null; provider:string|null; calories:number|null; avg_heartrate:number|null; max_heartrate:number|null; device_name:string|null};
export const WORKOUT_COLUMNS="id,name,sport_type,start_date,distance_m,moving_time_s,elev_gain_m,provider,calories,avg_heartrate,max_heartrate,device_name";
export const workoutName=(a:Workout)=>a.name?.trim() || a.sport_type || "Treino";
const known=(n:number|null)=>n!==null&&Number.isFinite(n)&&n>=0;
export const duration=(n:number|null)=>!known(n)?"—":[Math.floor(n!/3600),Math.floor(n!%3600/60),Math.floor(n!%60)].map((v,i)=>i?String(v).padStart(2,"0"):String(v)).join(":");
export const distance=(n:number|null)=>known(n)?(n!/1000).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+" km":"—";
export const pace=(a:Workout)=>a.distance_m&&a.distance_m>0&&a.moving_time_s&&a.moving_time_s>0?duration(Math.round(a.moving_time_s/(a.distance_m/1000))).replace(/^0:/,"")+" /km":"—";
export const workoutDate=(a:Workout)=>a.start_date&&Number.isFinite(Date.parse(a.start_date))?new Date(a.start_date).toLocaleDateString("pt-BR"):"Data indisponível";
const sources:Record<string,string>={garmin:"Garmin",strava:"Strava",apple_health:"Apple Health",health_connect:"Health Connect",fitbit:"Fitbit"};
export const workoutSummary=(a:Workout)=>"Treino compartilhado: "+workoutName(a).replace(/[\r\n]+/g," ")+"\n"+workoutDate(a)+"\nDistância: "+distance(a.distance_m)+"  •  Tempo: "+duration(a.moving_time_s)+"  •  Ritmo: "+pace(a);
export function WorkoutStats({workout:a}:{workout:Workout}){return <RunClubMetrics metrics={[{label:"Distância",value:distance(a.distance_m)},{label:"Tempo",value:duration(a.moving_time_s)},{label:"Ritmo",value:pace(a)}]}/>}
export default function RunClubTrainings({userId,onShare,demoWorkouts}:{userId:string;onShare:(a:Workout)=>void;demoWorkouts?:Workout[]}){
 const [rows,setRows]=useState<Workout[]>(demoWorkouts??[]),[loading,setLoading]=useState(!demoWorkouts),[error,setError]=useState(""),[period,setPeriod]=useState("all"),[sport,setSport]=useState("all"),[open,setOpen]=useState<string|null>(null),[retry,setRetry]=useState(0);
 useEffect(()=>{if(demoWorkouts){setRows(demoWorkouts);setLoading(false);return;}let live=true;setLoading(true);setRows([]);setError("");async function load(){try{
 const {data:{user},error}=await supabaseBrowser.auth.getUser();if(error||user?.id!==userId)throw Error("Sessão inválida");
 const all:Workout[]=[];for(let offset=0;;offset+=500){const {data,error}=await supabaseBrowser.from("imported_activities").select(WORKOUT_COLUMNS).eq("user_id",userId).order("start_date",{ascending:false,nullsFirst:false}).order("id").range(offset,offset+499);if(error)throw error;if(!live)return;all.push(...((data??[]) as Workout[]));if((data??[]).length<500)break;}if(live)setRows(all);
 }catch{if(live)setError("Não foi possível carregar seus treinos.");}finally{if(live)setLoading(false);}}void load();return()=>{live=false};},[userId,retry,demoWorkouts]);
 const records=useMemo(()=>{const badges=new Map<string,string[]>();const runs=rows.filter(a=>/run|jog/i.test(a.sport_type||"")&&Number(a.distance_m)>0&&Number(a.moving_time_s)>0);const award=(label:string,candidates:Workout[],score:(a:Workout)=>number)=>{const best=[...candidates].sort((a,b)=>score(b)-score(a)||Date.parse(a.start_date??"")-Date.parse(b.start_date??"")||a.id.localeCompare(b.id))[0];if(best)badges.set(best.id,[...(badges.get(best.id)||[]),label]);};award("Maior distância",runs,a=>Number(a.distance_m));for(const [label,d] of [["Melhor 5K",5000],["Melhor 10K",10000],["Melhor meia maratona",21097.5],["Melhor maratona",42195]] as const) award(label,runs.filter(a=>Math.abs(Number(a.distance_m)-d)<=d*.02),a=>-Number(a.moving_time_s));award("Melhor ritmo",runs,a=>Number(a.distance_m)/Number(a.moving_time_s));return badges;},[rows]);
 const filtered=useMemo(()=>{const date=new Date();date.setHours(0,0,0,0);if(period==="week")date.setDate(date.getDate()-6);if(period==="month")date.setDate(1);if(period==="year")date.setMonth(0,1);return rows.filter(a=>(period==="all"||!!a.start_date&&Date.parse(a.start_date)>=date.getTime())&&(sport==="all"||a.sport_type===sport));},[rows,period,sport]);
 const totals=useMemo(()=>filtered.reduce((t,a)=>({distance:t.distance+(known(a.distance_m)?a.distance_m!:0),time:t.time+(known(a.moving_time_s)?a.moving_time_s!:0),cal:t.cal+(known(a.calories)?a.calories!:0),calCount:t.calCount+(known(a.calories)?1:0)}),{distance:0,time:0,cal:0,calCount:0}),[filtered]);
 const chart=useMemo(()=>{const buckets=new Map<string,number>();for(const a of filtered){if(!a.start_date||!Number.isFinite(Date.parse(a.start_date)))continue;const d=new Date(a.start_date),key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+(period==="week"||period==="month"?"-"+String(d.getDate()).padStart(2,"0"):"");buckets.set(key,(buckets.get(key)||0)+(known(a.distance_m)?a.distance_m!:0)/1000);}return [...buckets].sort(([a],[b])=>a.localeCompare(b));},[filtered,period]);
 if(loading)return <p role="status" className="rc-muted">Carregando seus treinos…</p>;
 if(error)return <div><p className="rc-error" role="alert">{error}</p><button className="rc-secondary" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></div>;
 return <section aria-label="Histórico de treinos">
 <div className="rc-heading"><h2>Meus treinos</h2><span>{filtered.length} atividades</span></div>
 <div className="rc-filters"><select aria-label="Período" value={period} onChange={e=>{setPeriod(e.target.value);setOpen(null)}}><option value="all">Todo o histórico</option><option value="week">Últimos 7 dias</option><option value="month">Este mês</option><option value="year">Este ano</option></select><select aria-label="Esporte" value={sport} onChange={e=>{setSport(e.target.value);setOpen(null)}}><option value="all">Todos os esportes</option>{Array.from(new Set(rows.map(a=>a.sport_type).filter(Boolean))).map(s=><option key={s} value={s!}>{s}</option>)}</select></div>
 <RunClubMetrics total metrics={[{label:"Distância total",value:distance(totals.distance)},{label:"Tempo de treino",value:duration(totals.time)},{label:"Calorias registradas",value:totals.calCount?Math.round(totals.cal).toLocaleString("pt-BR")+" kcal":"—"},{label:"Atividades",value:filtered.length}]}/>
 {totals.calCount<filtered.length&&<p className="rc-muted">Todas as calorias disponíveis foram somadas; alguns treinos não têm esse dado.</p>}
 {chart.length>0&&<section className="rc-chart"><h3>Evolução da distância</h3><div className="rc-chart-scroll" tabIndex={0}><div className="rc-chart-bars">{chart.map(([date,km])=><div key={date} title={date+": "+km.toFixed(2)+" km"}><span>{km.toFixed(1)}</span><i style={{height:Math.max(2,Math.round(km/Math.max(1,...chart.map(x=>x[1]))*60))}}/><small>{date.length===10?date.slice(8)+"/"+date.slice(5,7):date.slice(5)+"/"+date.slice(2,4)}</small></div>)}</div></div></section>}
 <h3 className="rc-section-title">Histórico de atividades</h3>
 {!filtered.length?<p className="rc-muted">Nenhum treino encontrado neste período.</p>:<div className="rc-history">{filtered.map(a=><article key={a.id} className={"rc-workout"+(open===a.id?" rc-workout-expanded":"")}>
 <div className="rc-workout-row rc-workout-info">
  <Activity size={23} strokeWidth={1.7} aria-hidden="true"/><span><strong>{workoutName(a)}</strong><small>{workoutDate(a)}{a.provider?" · "+(sources[a.provider]||a.provider):""}</small><small>{distance(a.distance_m)} · {duration(a.moving_time_s)}</small>{records.has(a.id)&&<span className="rc-records" aria-label="Conquistas do treino">{records.get(a.id)?.map(record=><small className="rc-record" key={record}>{record}</small>)}</span>}</span>
 </div>
 <div className="rc-workout-actions">
  <button type="button" className="rc-workout-action rc-workout-share" onClick={()=>onShare(a)} aria-label={"Compartilhar treino: "+workoutName(a)}><Share2 size={17} strokeWidth={1.8} aria-hidden="true"/>Compartilhar</button>
  <button type="button" className="rc-workout-action rc-workout-details" aria-expanded={open===a.id} aria-controls={open===a.id?"rc-workout-detail-"+a.id:undefined} onClick={()=>setOpen(open===a.id?null:a.id)} aria-label={(open===a.id?"Ocultar detalhes de ":"Ver detalhes de ")+workoutName(a)}><ChevronDown size={17} strokeWidth={1.8} aria-hidden="true" style={{transform:open===a.id?"rotate(180deg)":undefined}}/>{open===a.id?"Ocultar detalhes":"Ver detalhes"}</button>
 </div>
 {open===a.id&&<div id={"rc-workout-detail-"+a.id} className="rc-workout-detail"><WorkoutStats workout={a}/><div className="rc-private-stats"><span>Calorias: {known(a.calories)?Math.round(a.calories!)+" kcal":"—"}</span><span>FC média: {known(a.avg_heartrate)?a.avg_heartrate+" bpm":"—"}</span><span>Elevação: {known(a.elev_gain_m)?a.elev_gain_m+" m":"—"}</span></div></div>}</article>)}</div>}
 </section>;
}
