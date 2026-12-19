import CoachChatScreen from "@/components/performance-ai/CoachChatScreen";
import CoachConversation from "@/components/performance-ai/CoachConversationV2";

export const dynamic = "force-dynamic";
export default function CoachChatDemoPage(){
  return <CoachChatScreen demo><CoachConversation demo profile={{weightKg:"",heightCm:"",age:"",gender:"",goal:"",goalDate:"",goalType:"",goalPriority:"",healthNotes:""}}
    training={{activities:[],stravaConnected:false}} meals={[]} weightLogs={[]} bioimpedanceLogs={[]} bloodTestLogs={[]} latestAnalysis={null}/></CoachChatScreen>;
}
