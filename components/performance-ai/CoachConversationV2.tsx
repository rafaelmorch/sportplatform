"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { Mic, ArrowUp, Square, ArrowUpRight } from "lucide-react";
import { getCoachChatSession, manageCoachAiConsent } from "@/lib/coach-chat-access";
import styles from "./coach-chat.module.css";
import { supabaseBrowser } from "@/lib/supabase-browser";
const CoachInlineDictation = registerPlugin<{
  start(options: { language: string }): Promise<{ transcript?: string; cancelled?: boolean }>;
  stop(): Promise<void>; cancel(): Promise<void>;
}>("CoachInlineDictation");
const CoachDictation = registerPlugin<{ dictate(options: { language: string }): Promise<{ transcript?: string; cancelled?: boolean }> }>("CoachDictation");

type MealRow = {
  id: string;
  meal_text: string;
  eaten_at: string;
  meal_type: string | null;
  protein_level: string | null;
  quality_level: string | null;
  ai_notes: string | null;
};

type BloodTestRow = {
  id: string;
  exam_date: string | null;
  hemoglobin: number | null;
  ferritin: number | null;
  vitamin_d: number | null;
  glucose: number | null;
  total_cholesterol: number | null;
  hdl: number | null;
  ldl: number | null;
  triglycerides: number | null;
  tsh: number | null;
  creatinine: number | null;
  notes: string | null;
  created_at: string;
};

type BioimpedanceRow = {
  id: string;
  assessment_date: string | null;
  weight_kg: number | null;
  body_fat_percent: number | null;
  muscle_mass_kg: number | null;
  visceral_fat: number | null;
  body_water_percent: number | null;
  bmr: number | null;
  notes: string | null;
  created_at: string;
};

type WeightLogRow = {
  id: string;
  weight_kg: number;
  created_at: string;
};

type StravaActivityRow = {
  id: string;
  athlete_id: number | null;
  name: string | null;
  type: string | null;
  sport_type: string | null;
  start_date: string | null;
  distance: number | null;
  moving_time: number | null;
  average_heartrate: number | null;
  max_heartrate: number | null;
};

type CoachConversationMessage = {
  id: string;
  role: "user" | "coach";
  content: string;
};

export type CoachChatContext = {
  profile: {
    weightKg: string;
    heightCm: string;
    age: string;
    gender: string;
    goal: string;
    goalDate: string;
    goalType: string;
    goalPriority: string;
    healthNotes: string;
  };
  training: {
    activities: StravaActivityRow[];
    stravaConnected: boolean;
  };
  meals: MealRow[];
  weightLogs: WeightLogRow[];
  bioimpedanceLogs: BioimpedanceRow[];
  bloodTestLogs: BloodTestRow[];
  latestAnalysis: any | null;
};

export default function CoachConversation({ profile, training, meals, weightLogs, bioimpedanceLogs, bloodTestLogs, latestAnalysis, demo = false }: CoachChatContext & { demo?: boolean }) {
  const supabase = useMemo(() => supabaseBrowser, []);

  const suggestions = [
    "Quero ajustar meu plano de treinamento",
    "O que devo treinar hoje?",
    "Como melhorar minha alimentação?",
    "Como está minha evolução?",
  ];

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<CoachConversationMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [conversationError, setConversationError] =
    useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [inlineListening, setInlineListening] = useState(false);
  const [finishingDictation, setFinishingDictation] = useState(false);
  const nativeDictating = useRef(false);
  const mounted = useRef(true);
  const recognitionRef = useRef<any>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sendLock = useRef(false);
  useEffect(() => { const body=bodyRef.current; if(body) body.scrollTo({top:body.scrollHeight,behavior:"smooth"}); }, [messages,sending,conversationError]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recognitionRef.current?.abort();
      if (nativeDictating.current) void CoachInlineDictation.cancel().catch(() => {});
    };
  }, []);
  const toggleRecording = async () => {
    if (Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("CoachInlineDictation")) {
      if (nativeDictating.current) {
        if (finishingDictation) return;
        setFinishingDictation(true);
        try { await CoachInlineDictation.stop(); }
        catch { if (mounted.current) setFinishingDictation(false); }
        return;
      }
      nativeDictating.current = true;
      setConversationError(null);
      setRecording(true);
      setInlineListening(true);
      try {
        const result = await CoachInlineDictation.start({ language: "pt-BR" });
        if (mounted.current && !result.cancelled && result.transcript) {
          setQuestion(previous => (previous + " " + result.transcript).trim().slice(0, 2000));
        }
      } catch (error) {
        if (mounted.current) setConversationError("Não foi possível reconhecer a voz. Tente novamente.");
      } finally {
        nativeDictating.current = false;
        if (mounted.current) {
          setRecording(false);
          setInlineListening(false);
          setFinishingDictation(false);
        }
      }
      return;
    }
    if (Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("CoachDictation")) {
      if (recording) return;
      setConversationError(null);
      setRecording(true);
      try {
        const result = await CoachDictation.dictate({ language: "pt-BR" });
        if (mounted.current && !result.cancelled && result.transcript) {
          setQuestion(previous => (previous + " " + result.transcript).trim().slice(0, 2000));
        }
      } catch {
        if (mounted.current) setConversationError("Não foi possível usar o ditado. Tente novamente ou use o microfone do teclado.");
      } finally {
        if (mounted.current) setRecording(false);
      }
      return;
    }
    if(recording){recognitionRef.current?.stop();return;}
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if(!Recognition){setConversationError("O ditado não está disponível neste aparelho. Use o microfone do teclado.");return;}
    try {
      const recognition = new Recognition();
      recognitionRef.current=recognition;
      recognition.lang="pt-BR";
      recognition.interimResults=false;
      recognition.continuous=false;
      recognition.onresult=(event:any)=>{if(!mounted.current)return;const transcript=Array.from(event.results as ArrayLike<any>).map((result:any)=>result[0].transcript).join(" ");setQuestion(previous=>(previous+" "+transcript).trim().slice(0,2000));};
      recognition.onend=()=>{if(mounted.current)setRecording(false);};
      recognition.onerror=()=>{if(!mounted.current)return;setRecording(false);setConversationError("Não foi possível reconhecer a voz. Tente novamente ou use o microfone do teclado.");};
      setConversationError(null);
      recognition.start();setRecording(true);
    } catch {setRecording(false);setConversationError("Não foi possível iniciar o ditado.");}
  };


  const submitQuestion = async (questionText?: string) => {
    const finalQuestion = (questionText ?? question).trim();

    if (!finalQuestion || sendLock.current || sending || recording) {
      return;
    }

    sendLock.current = true;
    if (demo) {
      setMessages(current => [...current, {id: `user-${Date.now()}`,role:"user",content:finalQuestion},{id:`coach-${Date.now()}`,role:"coach",content:"Esta é uma demonstração do novo chat. No app, a Ashley analisa seu perfil e seus registros de treinamento para responder a essa pergunta. Nenhum dado foi enviado à IA."}]);
      setQuestion(""); setConversationError(null); sendLock.current=false; return;
    }
    const previousMessages = messages.slice(-8);

    const userMessage: CoachConversationMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: finalQuestion,
    };

    setConversationError(null);
    setSending(true);

    try {
      const accessToken = await getCoachChatSession();
      if (!mounted.current) return;
      setMessages((current) => [...current, userMessage]);
      setQuestion("");
      const today = new Date();

      const currentDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      const response = await fetch("/api/performance-ai/coach-v2", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          question: finalQuestion,
          history: previousMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          athleteContext: {
            currentDate,
            profile,
            training: {
              stravaConnected: training.stravaConnected,
              activities: training.activities.slice(0, 30),
              activitiesAvailable: training.activities.length,
            },
            nutrition: {
              recentMeals: meals.slice(0, 20),
              mealsAvailable: meals.length,
            },
            weightHistory: weightLogs.slice(0, 10),
            bioimpedance: bioimpedanceLogs.slice(0, 5),
            bloodTests: bloodTestLogs.slice(0, 5),
            latestCoachAnalysis: latestAnalysis,
          },
        }),
      });

      const json = await response.json().catch(() => null);
      if (!mounted.current) return;

      if (!response.ok) {
        throw new Error(
          json?.error ??
            "Não foi possível obter uma resposta do Coach."
        );
      }

      const answer =
        typeof json?.answer === "string"
          ? json.answer.trim()
          : "";

      if (!answer) {
        throw new Error("O Coach retornou uma resposta vazia.");
      }

      if (
        json?.action === "update_plan" ||
        json?.action === "update_profile_and_plan"
      ) {
        const updatedPlan = json?.updatedPlan ?? null;

        if (!updatedPlan) {
          throw new Error(
            "O Coach tentou atualizar o plano, mas não retornou um plano válido."
          );
        }

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData?.user) {
          throw new Error(
            "Sua sessão expirou. Faça login novamente para salvar as alterações."
          );
        }

        const userId = authData.user.id;

        if (json?.action === "update_profile_and_plan") {
          const receivedUpdates =
            json?.profileUpdates &&
            typeof json.profileUpdates === "object"
              ? json.profileUpdates
              : null;

          if (!receivedUpdates) {
            throw new Error(
              "O Coach tentou atualizar o perfil, mas não informou o que deveria ser alterado."
            );
          }

          const allowedFields = [
            "weight_kg",
            "height_cm",
            "age",
            "gender",
            "goal",
            "goal_text",
            "goal_date",
            "goal_type",
            "goal_priority",
            "level",
            "days_per_week",
            "minutes_per_session",
            "sports",
            "health_notes",
          ] as const;

          const safeProfileUpdates: Record<
            string,
            unknown
          > = {};

          for (const field of allowedFields) {
            if (
              Object.prototype.hasOwnProperty.call(
                receivedUpdates,
                field
              )
            ) {
              safeProfileUpdates[field] =
                receivedUpdates[field];
            }
          }

          if (
            Object.keys(safeProfileUpdates).length === 0
          ) {
            throw new Error(
              "O Coach não retornou nenhuma alteração válida para o perfil."
            );
          }

          safeProfileUpdates.updated_at =
            new Date().toISOString();

          const { data: existingProfile, error: profileReadError } =
            await supabase
              .from("performance_ai_profiles")
              .select("id")
              .eq("user_id", userId)
              .maybeSingle();

          if (profileReadError) {
            throw new Error(
              `Não foi possível localizar o perfil: ${profileReadError.message}`
            );
          }

          if (existingProfile?.id) {
            const { error: profileUpdateError } =
              await supabase
                .from("performance_ai_profiles")
                .update(safeProfileUpdates)
                .eq("id", existingProfile.id)
                .eq("user_id", userId);

            if (profileUpdateError) {
              throw new Error(
                `O Coach não conseguiu atualizar o perfil: ${profileUpdateError.message}`
              );
            }
          } else {
            const { error: profileInsertError } =
              await supabase
                .from("performance_ai_profiles")
                .insert({
                  user_id: userId,
                  ...safeProfileUpdates,
                });

            if (profileInsertError) {
              throw new Error(
                `O Coach não conseguiu criar o perfil: ${profileInsertError.message}`
              );
            }
          }

          if (
            typeof safeProfileUpdates.weight_kg ===
              "number" &&
            Number.isFinite(
              safeProfileUpdates.weight_kg
            )
          ) {
            const { error: weightLogError } =
              await supabase
                .from("performance_ai_weight_logs")
                .insert({
                  user_id: userId,
                  weight_kg:
                    safeProfileUpdates.weight_kg,
                });

            if (weightLogError) {
              console.error(
                "O perfil foi atualizado, mas o histórico de peso não foi salvo:",
                weightLogError
              );
            }
          }
        }
        if (
          !Array.isArray(updatedPlan.days) ||
          updatedPlan.days.length !== 7
        ) {
          throw new Error(
            "O Coach retornou um plano sem os 7 dias necessários para atualizar o calendário."
          );
        }

        const now = new Date().toISOString();

        const dailyPlanRows = updatedPlan.days.map(
          (day: any, index: number) => {
            const planDate = new Date(
              `${currentDate}T12:00:00Z`
            );

            planDate.setUTCDate(
              planDate.getUTCDate() + index
            );

            return {
              user_id: userId,
              plan_date: planDate
                .toISOString()
                .slice(0, 10),
              training: day.training,
              nutrition: day.nutrition,
              coach_analysis: null,
              updated_at: now,
            };
          }
        );

        const { error: dailyPlanError } = await supabase
          .from("performance_ai_daily_plans")
          .upsert(dailyPlanRows, {
            onConflict: "user_id,plan_date",
          });

        if (dailyPlanError) {
          throw new Error(
            `O Coach criou o plano, mas não conseguiu atualizar o calendário: ${dailyPlanError.message}`
          );
        }

        const { error: saveError } = await supabase
          .from("performance_ai_ai_results")
          .insert({
            user_id: userId,
            analysis: updatedPlan,
          });

        if (saveError) {
          throw new Error(
            `O Coach realizou as alterações, mas não conseguiu salvar o novo plano: ${saveError.message}`
          );
        }

      }

      const coachMessage: CoachConversationMessage = {
        id: `coach-${Date.now()}`,
        role: "coach",
        content: answer,
      };

      setMessages((current) => [...current, coachMessage]);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Erro ao conversar com o Coach.";

      if (mounted.current) setConversationError(errorMessage);
    } finally {
      sendLock.current = false;
      if (mounted.current) setSending(false);
    }
  };

  return (
    <section id="coach-conversation" className={styles.conversation}>
      <div className={styles.body} ref={bodyRef}>
        {messages.length === 0 && <div className={styles.welcome}>
          <h1>Como posso te ajudar <span>hoje?</span></h1>
          <div className={styles.suggestions}>
          {suggestions.map(suggestion => <button type="button" key={suggestion} onClick={() => setQuestion(suggestion)} disabled={sending || recording}>
            <span>{suggestion}</span><ArrowUpRight size={17} strokeWidth={1.8} aria-hidden="true"/>
          </button>)}
          </div>
        </div>}
        <div className={styles.messages} aria-live="polite">
          {messages.map(message => <div key={message.id} className={message.role === "coach" ? styles.coachMessage : styles.userMessage}>
            {message.role === "coach" && <strong>Ashley</strong>}<div>{message.content}</div>
          </div>)}
          {sending && <div className={styles.coachMessage}><strong>Ashley</strong><div className={styles.thinking}>Pensando<span>…</span></div></div>}
        </div>
        {conversationError && <p role="alert" className={styles.error}>{conversationError}</p>}
      </div>
      <div className={styles.composer}>
        <div className={styles.input}>
          <textarea aria-label="Mensagem para Ashley" maxLength={2000} rows={2} value={question} placeholder="Pergunte à Ashley..." onChange={e=>setQuestion(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing&&!recording){e.preventDefault();void submitQuestion();}}}/>
          <div className={styles.actions}>
            {recording && <div className={styles.dictation} role="status" aria-live="polite">
              {inlineListening && !finishingDictation && <span className={styles.wave} aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{animationDelay:`${i*-.09}s`}}/>)}</span>}
              <small>{finishingDictation?"Transcrevendo…":inlineListening?"Ouvindo… toque para parar":"Ouvindo…"}</small>
            </div>}
            <button type="button" aria-label={recording?"Parar ditado":"Iniciar ditado"} onClick={toggleRecording} disabled={sending||finishingDictation} className={recording?styles.recording:styles.mic} title={recording?"Parar ditado":"Iniciar ditado"}>{recording?<Square size={18}/>:<Mic size={21}/>}</button>
            <button type="button" aria-label="Enviar mensagem" className={styles.send} disabled={!question.trim()||sending||recording} onClick={()=>void submitQuestion()}><ArrowUp size={23} strokeWidth={2.4}/></button>
          </div>
        </div>
        <div className={styles.disclaimer}>IA para fitness e bem-estar. Não substitui orientação médica.{!demo && <button type="button" disabled={sending || recording} onClick={()=>void manageCoachAiConsent().catch(()=>setConversationError("Não foi possível atualizar sua autorização."))}>Privacidade da IA</button>}</div>
      </div>
    </section>
  );
}
