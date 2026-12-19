"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {ImagePlus,ArrowLeft,X} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase-browser";
import {WorkoutStats,WORKOUT_COLUMNS,workoutName,workoutDate,workoutSummary,type Workout} from "./RunClubTrainings";

async function preparePhoto(file:File):Promise<Blob>{
 const url=URL.createObjectURL(file);
 try{
 const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error("Não foi possível abrir a imagem."));img.src=url;});
 const scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Não foi possível preparar a foto.");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
 return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Não foi possível preparar a foto.")),"image/jpeg",.88));
 }finally{URL.revokeObjectURL(url);}
}
type Props={communityId:string;userId:string;userName:string;workout:Workout|null;onCancel:()=>void;onPublished:()=>void;onDemoPublished?:(content:string,file:File|null)=>void};
export default function RunClubComposer({communityId,userId,userName,workout,onCancel,onPublished,onDemoPublished}:Props){
 const [body,setBody]=useState(""),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),input=useRef<HTMLInputElement>(null),draft=useRef<{id:string;file:File|null;url:string|null}|null>(null);
 useEffect(()=>{if(!file){setPreview("");return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
 function selectPhoto(next:File|null){if(lock.current)return;setError("");if(next&&(!["image/jpeg","image/png","image/webp"].includes(next.type)||next.size>10*1024*1024)){setError("Escolha uma imagem JPG, PNG ou WebP de até 10 MB.");if(input.current)input.current.value="";return;}setFile(next);}
 async function publish(e:FormEvent){e.preventDefault();if(lock.current||(!workout&&!body.trim()&&!file))return;lock.current=true;setBusy(true);setError("");
 try{
 if(onDemoPublished){const content=[workout?workoutSummary(workout):"",body.trim()].filter(Boolean).join("\n\n")||"Foto compartilhada";onDemoPublished(content,file);return;}
 const {data:{user},error:authError}=await supabaseBrowser.auth.getUser();if(authError||user?.id!==userId)throw Error("Sua sessão expirou. Entre novamente.");
 const {data:club,error:clubError}=await supabaseBrowser.from("app_membership_communities").select("created_by").eq("id",communityId).eq("is_active",true).maybeSingle();
 if(clubError||!club)throw Error("A comunidade não está disponível.");
 if(club.created_by!==userId){const {data:membership,error:membershipError}=await supabaseBrowser.from("app_membership_requests").select("status,subscription_status").eq("community_id",communityId).eq("user_id",userId).maybeSingle();
 if(membershipError||!membership||!["active","approved"].includes(membership.status)||!["active","trialing"].includes(membership.subscription_status??"active"))throw Error("Sua inscrição não permite publicar no feed.");
 }
 let snapshot="";
 if(workout){
 const {data:actual,error:activityError}=await supabaseBrowser.from("imported_activities").select(WORKOUT_COLUMNS).eq("id",workout.id).eq("user_id",userId).maybeSingle();
 if(activityError||!actual)throw Error("O treino não está mais disponível.");snapshot=workoutSummary(actual as Workout);if(snapshot!==workoutSummary(workout))throw Error("Os dados deste treino mudaram. Abra-o novamente para compartilhar.");
 }
 if(draft.current){const {data:existing,error:existingError}=await supabaseBrowser.from("app_membership_feed_posts").select("id").eq("id",draft.current.id).eq("user_id",userId).maybeSingle();
 if(existingError)throw Error("Não foi possível verificar a publicação anterior. Tente novamente.");if(existing){onPublished();return;}}
 if(!draft.current||draft.current.file!==file)draft.current={id:crypto.randomUUID(),file,url:null};
 const current=draft.current;
 if(file&&!current.url){const photo=await preparePhoto(file);const path=communityId+"/"+userId+"/"+current.id+".jpg";
 const {error:uploadError}=await supabaseBrowser.storage.from("membership-images").upload(path,photo,{contentType:"image/jpeg",upsert:false});
 if(uploadError)throw Error("Não foi possível enviar a foto. Tente novamente.");
 current.url=supabaseBrowser.storage.from("membership-images").getPublicUrl(path).data.publicUrl;}
 const content=[snapshot,body.trim()].filter(Boolean).join("\n\n")||"Foto compartilhada";
 const {error:insertError}=await supabaseBrowser.from("app_membership_feed_posts").insert({id:current.id,community_id:communityId,user_id:userId,author_name:userName,content,image_url:current.url});
 if(insertError)throw Error("Não foi possível publicar. Verifique sua conexão e tente novamente.");
 onPublished();
 }catch(err){setError(err instanceof Error?err.message:"Não foi possível compartilhar. Tente novamente.");}finally{lock.current=false;setBusy(false);}}
 return <form className="rc-composer" onSubmit={publish}>
 <button type="button" className="rc-back" disabled={busy} onClick={onCancel}><ArrowLeft size={18}/> Voltar</button>
 <h2>{workout?"Compartilhar treino":"Nova publicação"}</h2>
 {workout&&<section className="rc-workout-preview"><small>Treino selecionado</small><h3>{workoutName(workout)}</h3><p>{workoutDate(workout)}</p><WorkoutStats workout={workout}/></section>}
 <label className="rc-label" htmlFor="rc-post-text">Sua mensagem {workout?"(opcional)":""}</label>
 <textarea id="rc-post-text" maxLength={2000} rows={5} value={body} onChange={e=>setBody(e.target.value)} disabled={busy} placeholder={workout?"Como foi o seu treino?":"O que você quer compartilhar?"}/>
 <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>selectPhoto(e.target.files?.[0]??null)} disabled={busy}/>
 {preview&&<div className="rc-photo"><img src={preview} alt="Prévia da foto selecionada"/><button type="button" className="rc-remove-photo" disabled={busy} onClick={()=>{selectPhoto(null);if(input.current)input.current.value=""}} aria-label="Remover foto"><X size={20}/></button></div>}
 <button type="button" className="rc-secondary" disabled={busy} onClick={()=>input.current?.click()}><ImagePlus size={20}/> {file?"Trocar foto":"Adicionar foto"}</button>
 {file&&<p className="rc-muted">{onDemoPublished?"A foto será mostrada somente nesta demonstração local. Não será enviada para o servidor.":"A foto será publicada no Feed. Quem tiver o link direto da imagem poderá acessá-la."}</p>}
 {error&&<p role="alert" className="rc-error">{error}</p>}
 <button type="submit" className="sports-v2-primary rc-share" disabled={busy||(!workout&&!body.trim()&&!file)}>{busy?"Publicando…":onDemoPublished?"Simular publicação":"Publicar no feed"}</button>
 </form>;
}
