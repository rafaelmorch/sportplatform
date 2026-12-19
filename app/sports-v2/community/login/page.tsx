"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useEffect,useState,useRef,type FormEvent} from "react";
import {ArrowLeft} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase-browser";
export default function RunClubLogin(){
 const router=useRouter();
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false);
 useEffect(()=>{let active=true;void supabaseBrowser.auth.getSession().then(({data})=>{if(active&&data.session)router.replace("/sports-v2/community/inside");});return()=>{active=false};},[router]);
 async function signIn(e:FormEvent){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError("");try{
 const {data,error}=await supabaseBrowser.auth.signInWithPassword({email:email.trim(),password});if(error||!data.session)throw Error("Não foi possível entrar. Verifique seu e-mail e senha.");
 router.replace("/sports-v2/community/inside");
 }catch(err){setError(err instanceof Error?err.message:"Não foi possível entrar.");}finally{setBusy(false);lock.current=false;}}
 return <main className="sports-v2-community sports-v2-runclub"><div className="rc-panel"><Link href="/sports-v2/community" className="rc-back"><ArrowLeft size={18}/> Run Club</Link>
 <h2>Entre no Run Club</h2><p className="rc-muted">Use seu e-mail e senha da Plataforma Sports. Você voltará diretamente à comunidade V2.</p>
 <form className="rc-login-form" onSubmit={signIn}><label className="rc-label" htmlFor="v2-email">E-mail</label><input id="v2-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/><label className="rc-label" htmlFor="v2-password">Senha</label><input id="v2-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/>{error&&<p className="rc-error" role="alert">{error}</p>}<button className="sports-v2-primary rc-share" disabled={busy} type="submit">{busy?"Entrando…":"Entrar"}</button></form>
 <p className="rc-muted">Se você usa Google ou Apple, escolha a demonstração para visualizar a V2 sem sair da prévia.</p><Link href="/sports-v2/community/demo/inside" className="rc-secondary">Visualizar sem login</Link>
 </div></main>;
}
