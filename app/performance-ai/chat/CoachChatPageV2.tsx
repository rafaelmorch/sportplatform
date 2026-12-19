"use client";

import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {supabaseBrowser} from "@/lib/supabase-browser";
import CoachConversation,{type CoachChatContext} from "@/components/performance-ai/CoachConversationV2";
import CoachChatScreen from "@/components/performance-ai/CoachChatScreen";
import styles from "@/components/performance-ai/coach-chat.module.css";

export default function CoachChatPage() {
  const router=useRouter();
  const [context,setContext]=useState<CoachChatContext|null>(null);
  const [issue,setIssue]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try{
        const {data:{user},error}=await supabaseBrowser.auth.getUser();
        if(error||!user){if(active) router.replace("/login");return;}
        const uid=user.id;
        const [p,m,w,b,blood,a,ai]=await Promise.all([
          supabaseBrowser.from("performance_ai_profiles").select("*").eq("user_id",uid).maybeSingle(),
          supabaseBrowser.from("performance_ai_meals").select("id,meal_text,eaten_at,meal_type,protein_level,quality_level,ai_notes").eq("user_id",uid).order("eaten_at",{ascending:false}).limit(10),
          supabaseBrowser.from("performance_ai_weight_logs").select("id,weight_kg,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(10),
          supabaseBrowser.from("performance_ai_bioimpedance").select("id,assessment_date,weight_kg,body_fat_percent,muscle_mass_kg,visceral_fat,body_water_percent,bmr,notes,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(5),
          supabaseBrowser.from("performance_ai_blood_tests").select("id,exam_date,hemoglobin,ferritin,vitamin_d,glucose,total_cholesterol,hdl,ldl,triglycerides,tsh,creatinine,notes,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(5),
          supabaseBrowser.from("imported_activities").select("id,name,sport_type,start_date,distance_m,moving_time_s,avg_heartrate,max_heartrate,provider").eq("user_id",uid).order("start_date",{ascending:false}).limit(30),
          supabaseBrowser.from("performance_ai_ai_results").select("analysis").eq("user_id",uid).order("created_at",{ascending:false}).limit(1).maybeSingle(),
        ]);
        if(!active)return;
        const profile=p.data;
        const activities=(a.data??[]).map(item=>({
          id:`${item.provider??"imported"}-${item.id}`,athlete_id:null,name:item.name??null,type:item.sport_type??null,sport_type:item.sport_type??null,start_date:item.start_date??null,
          distance:item.distance_m!=null?Number(item.distance_m):null,moving_time:item.moving_time_s!=null?Number(item.moving_time_s):null,average_heartrate:item.avg_heartrate!=null?Number(item.avg_heartrate):null,max_heartrate:item.max_heartrate!=null?Number(item.max_heartrate):null
        }));
        if([p,m,w,b,blood,a,ai].some(result=>result.error))setIssue("Alguns registros não puderam ser carregados. A Ashley usará apenas os dados disponíveis.");
        setContext({
          profile:{
            weightKg:profile?.weight_kg?.toString()??"",heightCm:profile?.height_cm?.toString()??"",age:profile?.age?.toString()??"",gender:profile?.gender??"",
            goal:profile?.goal_text??profile?.goal??"",goalDate:profile?.goal_date??"",goalType:profile?.goal_type??"",goalPriority:profile?.goal_priority??"",healthNotes:profile?.health_notes??""
          },
          training:{activities,stravaConnected:activities.length>0},
          meals:m.data??[],weightLogs:w.data??[],bioimpedanceLogs:b.data??[],bloodTestLogs:blood.data??[],latestAnalysis:ai.data?.analysis??null
        });
      }catch{
        if(active){setFailed(true);setIssue("Não foi possível carregar a conversa. Tente novamente.");}
      }
    };
    void load();return()=>{active=false};
  },[router]);
  return <CoachChatScreen>
    {context ? <div style={{display:"flex",flexDirection:"column",flex:1,minHeight:0,minWidth:0}}>
      {issue&&<p role="status" className={styles.loadError}>{issue}</p>}
      <CoachConversation {...context}/>
    </div> : <div className={styles.loading}>{failed?<><p>{issue}</p><button type="button" onClick={()=>location.reload()}>Tentar novamente</button></>:"Carregando seus dados…"}</div>}
  </CoachChatScreen>;
}
