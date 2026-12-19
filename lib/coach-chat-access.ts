"use client";
import {supabaseBrowser} from "@/lib/supabase-browser";
import {COACH_CHAT_CONSENT_VERSION} from "./coach-chat-consent-version";

type Choice="enable"|"disable"|"cancel";
let pending:Promise<Choice>|null=null;
function consentDialog(granted:boolean):Promise<Choice>{
  if(typeof document==="undefined")return Promise.resolve("cancel");
  if(pending)return pending;
  pending=new Promise<Choice>(resolve=>{
    const dialog=document.createElement("dialog");
    dialog.style.cssText="box-sizing:border-box;width:min(calc(100% - 28px),440px);max-height:85dvh;overflow:auto;background:#191c20;color:#f8f9fa;border:1px solid #3b3d42;border-radius:5px;padding:24px;margin:auto;font-family:Montserrat,system-ui,sans-serif;";
    dialog.setAttribute("aria-labelledby","coach-ai-consent-title");
    const style=document.createElement("style");style.textContent="dialog.coach-ai-consent::backdrop{background:rgba(0,0,0,.75)}";
    dialog.className="coach-ai-consent";dialog.append(style);
    const title=document.createElement("h2");title.id="coach-ai-consent-title";title.textContent="Privacidade da inteligência artificial";title.style.cssText="font-size:21px;margin:0 0 12px;color:#ffc21c;font-weight:700;";
    dialog.append(title);
    for(const content of [
      "Para personalizar as respostas, a Ashley envia à OpenAI sua pergunta, o histórico recente da conversa e os dados relevantes de perfil, treinos, alimentação, peso e saúde que você registrou ou sincronizou.",
      "Autorizar esse processamento é sua escolha. Você pode revogar a autorização nesta tela a qualquer momento."
    ]){const p=document.createElement("p");p.textContent=content;p.style.cssText="font-size:13px;line-height:1.65;margin:0 0 12px;color:#d1d4d8;";dialog.append(p)}
    const link=document.createElement("a");link.href="/privacy";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Política de privacidade";link.style.cssText="color:#ffc21c;font-size:13px;display:inline-block;margin:0 0 18px;";dialog.append(link);
    let choice:Choice="cancel";
    function button(label:string,selection:Choice,primary:boolean){
      const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="display:block;width:100%;min-height:45px;margin-top:8px;border:1px solid "+(primary?"#ffc21c":"#555a61")+";border-radius:3px;padding:10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:"+(primary?"#ffc21c":"transparent")+";color:"+(primary?"#111":"#f4f4f5")+";";b.addEventListener("click",()=>{choice=selection;dialog.close()});dialog.append(b);
    }
    if(granted){button("Manter autorização","cancel",true);button("Revogar autorização","disable",false)}
    else {button("Autorizar processamento","enable",true);button("Agora não","cancel",false)}
    dialog.addEventListener("close",()=>{dialog.remove();resolve(choice)},{once:true});
    document.body.append(dialog);try{dialog.showModal()}catch{dialog.remove();resolve("cancel")}
  }).finally(()=>{pending=null});
  return pending;
}
async function readUser(){
  const {data:{user},error}=await supabaseBrowser.auth.getUser();
  if(error||!user)throw Error("Sua sessão expirou. Entre novamente no app.");
  return user;
}
function accepted(user:{user_metadata:Record<string,unknown>}){
  return user.user_metadata?.sports_coach_chat_consent_version===COACH_CHAT_CONSENT_VERSION&&user.user_metadata?.sports_coach_chat_consent_granted===true;
}
async function saveConsent(granted:boolean){
  const {error}=await supabaseBrowser.auth.updateUser({data:{sports_coach_chat_consent_version:COACH_CHAT_CONSENT_VERSION,sports_coach_chat_consent_granted:granted,sports_coach_chat_consent_updated_at:new Date().toISOString()}});
  if(error)throw Error("Não foi possível salvar sua autorização. Tente novamente.");
}
export async function getCoachChatSession(){
  const user=await readUser();
  if(!accepted(user)){
    if(await consentDialog(false)!=="enable")throw Error("A pergunta não foi enviada. Você pode autorizar o processamento quando quiser.");
    await saveConsent(true);
  }
  const {data:{session}}=await supabaseBrowser.auth.getSession();
  if(!session)throw Error("Sua sessão expirou. Entre novamente no app.");
  return session.access_token;
}
export async function manageCoachAiConsent(){
  const user=await readUser();
  const choice=await consentDialog(accepted(user));
  if(choice==="enable") await saveConsent(true);
  if(choice==="disable") await saveConsent(false);
}
