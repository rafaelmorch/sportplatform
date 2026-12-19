"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {MessageCircle,Activity,CalendarDays,ArrowRight} from "lucide-react";
import RunClubFeed,{type RunClubFeedPost} from "@/components/sports-v2/RunClubFeed";
import RunClubTrainings,{type Workout,workoutSummary} from "@/components/sports-v2/RunClubTrainings";
import RunClubTrainingPlans from "@/components/sports-v2/RunClubTrainingPlans";
import RunClubComposer from "@/components/sports-v2/RunClubComposer";

const DEMO_ID="preview-run-club",DEMO_USER="preview-athlete";
const tabs=[{id:"feed",label:"Feed",icon:MessageCircle},{id:"trainings",label:"Meus treinos",icon:Activity},{id:"plans",label:"Training Plan",icon:CalendarDays}] as const;
type Tab=typeof tabs[number]["id"];
const makeWorkout=(id:string,name:string,date:string,km:number,seconds:number,provider:string,calories:number):Workout=>({id,name,sport_type:"Running",start_date:date,distance_m:km*1000,moving_time_s:seconds,elev_gain_m:25,provider,calories,avg_heartrate:142,max_heartrate:159,device_name:null});
const WORKOUTS:Workout[]=[
 makeWorkout("demo-1","Corrida da manhã","2026-12-18T12:30:00Z",8.12,2723,"garmin",512),
 makeWorkout("demo-2","Treino de ritmo","2026-12-16T12:00:00Z",5.04,1470,"strava",324),
 makeWorkout("demo-3","Longão de domingo","2026-12-13T12:00:00Z",15.20,5325,"apple_health",910),
 makeWorkout("demo-4","Corrida leve","2026-12-11T12:00:00Z",6.01,2185,"garmin",370),
 makeWorkout("demo-5","Primeiros 10 km","2026-12-08T12:00:00Z",10.03,3390,"strava",650),
];
const EXAMPLE_POSTS:RunClubFeedPost[]=[
 {id:"sample-post-1",community_id:DEMO_ID,user_id:"demo-member-1",author_name:"Alex · Exemplo",content:workoutSummary(WORKOUTS[0])+"\n\nTreino feito! Nada melhor que começar o dia correndo com a comunidade.",image_url:"/sports-v2/community-dark.webp",created_at:"2026-12-18T13:00:00Z",likes:18,comments_count:0},
 {id:"sample-post-2",community_id:DEMO_ID,user_id:"demo-member-2",author_name:"Camila · Exemplo",content:workoutSummary(WORKOUTS[1])+"\n\nMais um dia de treino. Nos vemos no próximo evento!",image_url:null,created_at:"2026-12-16T13:00:00Z",likes:12,comments_count:0},
];
export default function RunClubDemoPage(){
 const [tab,setTab]=useState<Tab>("feed");
 const [composer,setComposer]=useState<{workout:Workout|null}|null>(null);
 const [posts,setPosts]=useState(EXAMPLE_POSTS);
 const [published,setPublished]=useState(false);
 const photoUrls=useRef<string[]>([]);
 useEffect(()=>()=>{photoUrls.current.forEach(url=>URL.revokeObjectURL(url));},[]);
 function publish(content:string,file:File|null){
  const image_url=file?URL.createObjectURL(file):null;if(image_url)photoUrls.current.push(image_url);
  setPosts(old=>[{id:crypto.randomUUID(),community_id:DEMO_ID,user_id:DEMO_USER,author_name:"Você · Demonstração",content,image_url,created_at:new Date().toISOString(),likes:0,comments_count:0},...old]);
  setComposer(null);setTab("feed");setPublished(true);
 }
 return <main className="sports-v2-community sports-v2-runclub">
 <section className="sports-v2-runclub-hero" aria-labelledby="demo-runclub-title"><div className="sports-v2-runclub-hero-copy"><h1 id="demo-runclub-title">Run Club</h1><p>Comunidade de corrida</p></div></section>
 <div className="rc-demo-notice"><div><strong>Prévia interativa</strong><small>Dados de exemplo. Nada é enviado ao Supabase.</small></div><Link href="/sports-v2/community" className="sports-v2-link">Acesso real <ArrowRight size={14}/></Link></div>
 <nav className="rc-tabs" aria-label="Seções do Run Club">{tabs.map(({id,label,icon:Icon})=><button key={id} type="button" aria-pressed={tab===id} disabled={!!composer} onClick={()=>{setTab(id);setPublished(false)}}><Icon size={19} strokeWidth={1.7}/>{label}</button>)}</nav>
 <div className="rc-panel">
 {composer?<RunClubComposer communityId={DEMO_ID} userId={DEMO_USER} userName="Você · Demonstração" workout={composer.workout} onCancel={()=>setComposer(null)} onPublished={()=>{}} onDemoPublished={publish}/>
 :tab==="feed"?<div className="sports-v2-feed">{published&&<p className="rc-success" role="status">Publicação simulada! Confira como ela aparece no feed.</p>}<RunClubFeed communityId={DEMO_ID} userId={DEMO_USER} userName="Você · Demonstração" demoPosts={posts} onCompose={()=>{setPublished(false);setComposer({workout:null})}}/></div>
 :tab==="trainings"?<RunClubTrainings userId={DEMO_USER} demoWorkouts={WORKOUTS} onShare={workout=>setComposer({workout})}/>
 :<RunClubTrainingPlans userId={DEMO_USER} communityId={DEMO_ID} demo/>}
 </div>
 </main>;
}
