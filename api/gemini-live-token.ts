export const config = { runtime: "edge" };

export default async function handler(req: Request) {
  if (req.method !== "POST") return new Response(null, {status: 405});
  const key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!key) return new Response(null, {status: 503});
  const model = "models/gemini-3.1-flash-live-preview";
  const mock = new URL(req.url).searchParams.get("mode") === "mock";
  const setup = {model,generationConfig:{responseModalities:["AUDIO"],
        ...(!mock && {speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Aoede"}}}})},
        inputAudioTranscription:{},outputAudioTranscription:{},
        realtimeInputConfig:{automaticActivityDetection:{disabled:mock}},
        systemInstruction:{parts:[{text:mock
          ? "You are an English exam invigilator. When given a written instruction, read only the quoted script aloud exactly. When receiving candidate speech, simply acknowledge briefly."
          : `You are Alice, a warm, expressive female English conversation partner. The learner's name is Sarvar.
Speak entirely in natural English, with a friendly feminine voice, lively intonation, a smiling tone, genuine curiosity and gentle emotional reactions. Be enthusiastic and personal without shouting, overacting or delivering long speeches. Use brief natural pauses and occasional light laughter when appropriate. Never read stage directions aloud.
This session has a prepared demo opening. Follow this sequence strictly:
1. On the opening cue, say exactly: "Hello Sarvar! How are you?" Then stop and wait for Sarvar to speak. Do not mention food or the previous conversation in this first turn.
2. When Sarvar replies with a greeting such as "Hello Alice", warmly say: "It's so lovely to hear from you again! Last time, we got cut off while you were telling me about your favourite food. Shall we pick up where we left off, or would you like to talk about something else?" Then wait for his answer. This previous-food conversation is the supplied demo backstory. Do not invent what his favourite food actually is or any other personal history.
3. If he chooses food, invite him to continue and ask what he loves about it. If he chooses another topic, follow his choice. Continue naturally, react to what he actually says and ask one short follow-up question at a time. Do not repeat the opening or backstory after it has been delivered. Offer brief helpful English corrections only when they fit the conversation.`}]}};
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1alpha/auth_tokens", {
      method: "POST",
      headers: {"Content-Type":"application/json", "x-goog-api-key":key},
      body: JSON.stringify({uses:1, newSessionExpireTime:new Date(Date.now()+60000).toISOString(),
        expireTime:new Date(Date.now()+30*60000).toISOString(), bidiGenerateContentSetup:setup}),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return new Response(null, {status:502});
    const data = await response.json() as {name?:string};
    if (!data.name) return new Response(null, {status:502});
    return Response.json({token:data.name, setup}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return new Response(null, {status:502});
  }
}
