"use client";
import {useEffect,useState,useRef} from "react";
import {ArrowLeft,ChevronRight,CheckCircle2,Dumbbell,PersonStanding,Target} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase-browser";
type Session={title:string;duration:string;steps:string[]};
// Optional video URLs keyed by program:week:day:step (all numbers are 1-based).
const stepVideos:Record<string,string>=Object.fromEntries(Array.from({length:8},(_,w)=>Array.from({length:3},(_,d)=>["5k:"+(w+1)+":"+(d+1)+":1","https://www.youtube.com/watch?v=y-CTIys2HPc"])).flat());
for(let w=1;w<=2;w++)for(let d=1;d<=3;d++)stepVideos["5k:"+w+":"+d+":2"]="https://www.youtube.com/watch?v=LsvhNS4w8zc";
for(let w=5;w<=8;w++)for(let d=1;d<=3;d++)stepVideos["5k:"+w+":"+d+":2"]="https://www.youtube.com/watch?v=bQVFd9gA7w8";
function videoEmbed(url:string):string|null{try{const u=new URL(url);if(u.protocol!=="https:")return null;if(u.hostname==="drive.google.com"){const id=u.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1]??u.searchParams.get("id");return id&&/^[\w-]+$/.test(id)?"https://drive.google.com/file/d/"+id+"/preview":null;}if(["www.youtube.com","youtube.com","youtu.be"].includes(u.hostname)){const id=u.hostname==="youtu.be"?u.pathname.slice(1):u.searchParams.get("v");const start=parseInt(u.searchParams.get("t")||"0",10);return id&&/^[\w-]{11}$/.test(id)?"https://www.youtube-nocookie.com/embed/"+id+(start>0?"?start="+start:""):null;}return null;}catch{return null;}}
function displaySteps(p:Plan,s:Session){return p.id==='mobility'?s.steps:[...s.steps,p.id==='5k'||p.id==='10k'?'Post-workout stretching (optional, 3–5 min): gently stretch calves, quadriceps and hip flexors for 15–20 seconds per side, without bouncing or pain.':'Post-workout stretching (optional, 3–5 min): gently stretch the muscles used today for 15–20 seconds, without bouncing or pain.'];}
type Plan={id:string;name:string;title:string;weeks:number;days:number;description:string;sessions:Session[]};
const plans:Plan[]=[
{id:"5k",name:"Corrida 5 km",title:"Seus primeiros 5 km",weeks:8,days:3,description:"Ganhe confiança com sessões leves de corrida e caminhada.",sessions:[
{title:"Run & Walk",duration:"20 min",steps:["Warm up with 5 minutes of walking.","Alternate 1 minute of easy jogging and 2 minutes of walking for 10 minutes.","Cool down with 5 minutes of walking."]},
{title:"Easy Run & Walk",duration:"20 min",steps:["Walk for 5 minutes.","Alternate comfortable jogging and walking for 10 minutes.","Walk for 5 minutes."]},
{title:"Endurance Session",duration:"25 min",steps:["Walk for 5 minutes.","Alternate easy jogging and walking for 15 minutes.","Walk for 5 minutes."]}]},
{id:"10k",name:"Corrida 10 km",title:"Prepare-se para os 10 km",weeks:10,days:4,description:"Para corredores que já percorrem 5 km confortavelmente.",sessions:[
{title:"Easy Run",duration:"25 min",steps:["Walk for 5 minutes.","Run at conversational effort for 15 minutes.","Walk for 5 minutes."]},
{title:"Recovery Run",duration:"20 min",steps:["Walk for 5 minutes.","Jog gently for 10 minutes.","Walk for 5 minutes."]},
{title:"Steady Run",duration:"30 min",steps:["Warm up for 5 minutes.","Run comfortably for 20 minutes.","Cool down for 5 minutes."]},
{title:"Endurance Run",duration:"35 min",steps:["Walk for 5 minutes.","Run or walk at easy effort for 25 minutes.","Walk for 5 minutes."]}]},
{id:"strength",name:"Fortalecimento muscular",title:"Força para corredores",weeks:4,days:3,description:"Desenvolva força com movimentos controlados.",sessions:[
{title:"Lower Body",duration:"20 min",steps:["Warm up with gentle walking.","Chair squats: 2 sets of 8.","Glute bridges: 2 sets of 8.","Supported calf raises: 2 sets of 10."]},
{title:"Upper Body & Core",duration:"20 min",steps:["Warm up gently.","Wall push-ups: 2 sets of 8.","Bird dogs: 2 sets of 6 per side.","Rest between sets."]},
{title:"Full Body",duration:"20 min",steps:["Warm up gently.","Chair squats and wall push-ups: 2 sets of 8 each.","Glute bridges: 2 sets of 8."]}]},
{id:"mobility",name:"Alongamento e mobilidade",title:"Mobilidade diária",weeks:4,days:3,description:"Rotinas de mobilidade para movimentos confortáveis.",sessions:[
{title:"Lower Body Mobility",duration:"15 min",steps:["Walk gently to warm up.","Calf and hip flexor stretches: 20 seconds per side.","Gentle ankle circles: 10 per side."]},
{title:"Upper Body Mobility",duration:"15 min",steps:["Shoulder circles: 10 each direction.","Gentle thoracic rotations: 6 per side.","Relaxed breathing and comfortable stretches."]},
{title:"Full Body Mobility",duration:"15 min",steps:["Warm up with walking.","Gentle hip, ankle and shoulder mobility.","Finish with relaxed breathing."]}]},
{id:"posture",name:"Fortalecimento postural",title:"Core e estabilidade",weeks:4,days:3,description:"Pratique exercícios controlados de core e estabilidade.",sessions:[
{title:"Core Control",duration:"15 min",steps:["Warm up gently.","Bird dogs: 2 sets of 6 per side.","Dead bugs: 2 sets of 6 per side."]},
{title:"Upper Back Stability",duration:"15 min",steps:["Gentle shoulder circles.","Wall slides: 2 sets of 8.","Shoulder blade squeezes: 2 sets of 8."]},
{title:"Balance & Stability",duration:"15 min",steps:["Supported single-leg balance: 15 seconds per side.","Glute bridges: 2 sets of 8.","Bird dogs: 2 sets of 6 per side."]}]}];

// Conservative demonstration schedules; repeat or reduce a week if needed.
const runMinutes:Record<string,number[][]>={
"5k":[[10,10,15],[12,12,16],[14,14,18],[12,12,16],[16,16,20],[18,18,22],[20,20,25],[15,15,25]],
"10k":[[15,10,20,25],[18,12,22,28],[20,12,24,30],[16,10,20,25],[22,15,25,35],[24,15,28,38],[25,18,30,42],[20,12,25,32],[28,18,32,45],[20,12,20,40]]
};
function weekSessions(p:Plan,w:number):Session[]{
if(p.id==="5k"||p.id==="10k")return p.sessions.map((s,i)=>{const m=runMinutes[p.id][w-1][i];const ratio=["1 minute jogging / 2 minutes walking","1 minute jogging / 2 minutes walking","2 minutes jogging / 2 minutes walking","1 minute jogging / 2 minutes walking","3 minutes jogging / 2 minutes walking","4 minutes jogging / 2 minutes walking","5 minutes jogging / 2 minutes walking","4 minutes jogging / 2 minutes walking"][w-1];return {...s,duration:(m+10)+" min",steps:["Warm up with 5 minutes of easy walking.",p.id==="5k"?"For "+m+" minutes, alternate "+ratio+". Walk more whenever needed.":"Run or walk at conversational effort for "+m+" minutes. Keep recovery days especially easy.","Cool down with 5 minutes of walking."]}});
return p.sessions.map(s=>({...s,steps:s.steps.map(t=>{if(p.id==="mobility")return t.replace(/20 seconds/g,[20,20,25,25][w-1]+" seconds").replace(/10 per side/g,[10,10,12,12][w-1]+" per side");return t.replace(/2 sets of (\d+)/g,(_,n)=>"2 sets of "+(Number(n)+[0,1,2,0][w-1])).replace(/15 seconds per side/g,[15,20,25,20][w-1]+" seconds per side")})}));
}

export default function RunClubTrainingPlans({userId,communityId,demo=false}:{userId:string;communityId:string;demo?:boolean}){
 const [ready,setReady]=useState(demo),[saving,setSaving]=useState(false),[error,setError]=useState(""),[selected,setSelected]=useState<Plan|null>(null),[week,setWeek]=useState(1),[day,setDay]=useState<number|null>(null),[done,setDone]=useState<Record<string,boolean>>({}),[retry,setRetry]=useState(0);
 const lock=useRef(false);
 useEffect(()=>{if(demo){setReady(true);return;}let live=true;setReady(false);setError("");async function load(){try{const {data:{user},error}=await supabaseBrowser.auth.getUser();if(error||user?.id!==userId)throw Error("Session expired");const result=await supabaseBrowser.from("app_training_progress").select("program_id,week,day").eq("user_id",userId).eq("community_id",communityId);if(result.error)throw result.error;if(live){setDone(Object.fromEntries((result.data??[]).map(row=>[row.program_id+":"+row.week+":"+(row.day-1),true])));setReady(true);}}catch{if(live)setError("Não foi possível carregar o progresso.");}}void load();return()=>{live=false};},[userId,communityId,retry,demo]);
 async function toggle(key:string){if(demo){setDone(old=>({...old,[key]:!old[key]}));return;}if(lock.current)return;lock.current=true;setSaving(true);setError("");const [program_id,w,d]=key.split(":");const row={user_id:userId,community_id:communityId,program_id,week:Number(w),day:Number(d)+1};try{const result=done[key]?await supabaseBrowser.from("app_training_progress").delete().match(row):await supabaseBrowser.from("app_training_progress").upsert(row,{onConflict:"user_id,community_id,program_id,week,day",ignoreDuplicates:true});if(result.error)throw result.error;setDone(prev=>({...prev,[key]:!prev[key]}));}catch{setError("Não foi possível salvar seu progresso.");}finally{lock.current=false;setSaving(false);}}
 const progress=(p:Plan)=>Object.keys(done).filter(k=>k.startsWith(p.id+":")&&done[k]).length;
 if(!ready)return <div><p role={error?"alert":"status"} className={error?"rc-error":"rc-muted"}>{error||"Carregando os planos…"}</p>{error&&<button className="rc-secondary" onClick={()=>setRetry(x=>x+1)}>Tentar novamente</button>}</div>;
 const sessions=selected?weekSessions(selected,week):[],session=day!==null?sessions[day]:null,key=selected&&day!==null?selected.id+":"+week+":"+day:"";
 return <section className="rc-plans">
 {selected&&<button className="rc-back" onClick={()=>day!==null?setDay(null):setSelected(null)} disabled={saving}><ArrowLeft size={18}/>Voltar</button>}
 <h2>{session?.title??selected?.title??"Plano de treinamento"}</h2>
 <p className="rc-muted">Programas demonstrativos · Orientações gerais de atividade física</p>
 {error&&<p className="rc-error" role="alert">{error}</p>}
 {!selected?<div className="rc-program-grid">{plans.map(p=>{
 const completed=progress(p),total=p.weeks*p.days;
 return <button type="button" key={p.id} className="rc-program-card" onClick={()=>{setSelected(p);setWeek(1);setDay(null)}}>
  <span className="rc-program-watermark" aria-hidden="true">
    {p.id==="5k"?"5K":p.id==="10k"?"10K":p.id==="strength"?<Dumbbell strokeWidth={1.2}/>:p.id==="mobility"?<PersonStanding strokeWidth={1.2}/>:<Target strokeWidth={1.2}/>}
  </span>
  <span className="rc-program-copy"><strong>{p.name}</strong><span className="rc-program-description">{p.description}</span></span>
  <span className="rc-program-bottom">
   <span className="rc-program-meta"><small>{p.weeks} semanas · {p.days} dias/semana</small><small>{completed}/{total} treinos</small></span>
   <span className="rc-program-progress"><progress aria-label={"Progresso "+p.name} max={total} value={completed}/><ChevronRight size={21} strokeWidth={1.7} aria-hidden="true"/></span>
  </span>
 </button>})}</div>
 :session&&day!==null?<div className="rc-session"><p>Semana {week} · Dia {day+1} · {session.duration}</p><ol>{displaySteps(selected,session).map((step,i)=>{const url=step.startsWith("Post-workout stretching")?"https://www.youtube.com/watch?v=FQrIcgY4yG8&t=10s":stepVideos[selected.id+":"+week+":"+(day+1)+":"+(i+1)];const embed=url?videoEmbed(url):null;return <li key={i}>{step}{embed&&<iframe src={embed} title={"Vídeo da etapa "+(i+1)} loading="lazy" allowFullScreen/>}</li>})}</ol><button type="button" className="sports-v2-primary rc-share" disabled={saving} onClick={()=>toggle(key)}>{done[key]?"Desmarcar treino concluído":"Marcar como concluído"}</button></div>
 :<><div className="rc-progress"><strong>{progress(selected)}/{selected.weeks*selected.days} treinos concluídos</strong><progress aria-label="Progresso" max={selected.weeks*selected.days} value={progress(selected)}/></div><label className="rc-label">Semana <select value={week} onChange={e=>setWeek(Number(e.target.value))}>{Array.from({length:selected.weeks},(_,i)=><option key={i} value={i+1}>Semana {i+1}</option>)}</select></label><div className="rc-plan-list rc-session-list">{sessions.map((s,i)=><button key={i} className="rc-plan-row" onClick={()=>setDay(i)}><div><small>Dia {i+1} · {s.duration}</small><strong>{s.title}</strong></div>{done[selected.id+":"+week+":"+i]?<CheckCircle2 size={22}/>:<ChevronRight size={22}/>}</button>)}</div></>}
 <p className="rc-muted">Conteúdo demonstrativo, não individualizado ou revisado por um profissional. Descanse entre os dias de treino conforme necessário. Interrompa se sentir dor, tontura ou sintomas incomuns e procure orientação médica.</p>
 </section>;
}
