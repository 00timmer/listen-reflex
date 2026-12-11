// Listen Reflex — seed listening cards.
// These use browser TTS as PLACEHOLDER audio so the training loop works today.
// Real human-voice clips (with word timing) will come from the Python factory
// (yt-dlp + WhisperX) and replace `tts:true` with `audio`, `start`, `end`.
//
// Card shape:
// { id, transcript, tts, audio, start, end, topic, tags[], level }
//   tags examples: reduction, contraction, linking, first_word, similar_sound
//
// NOTE: TTS cannot reproduce real reductions (it says "going to" even for "gonna").
// Cards tagged `reduction`/`contraction` are only rough stand-ins until the
// factory supplies real audio. That limitation is by design, not a bug.

window.SEED_CARDS = [
  { id: "s001", transcript: "Did you already eat?", tts: true, topic: "small_talk", tags: ["first_word", "linking"], level: 1 },
  { id: "s002", transcript: "What are you gonna do later?", tts: true, topic: "small_talk", tags: ["reduction", "first_word"], level: 1 },
  { id: "s003", transcript: "I was gonna call you.", tts: true, topic: "phone", tags: ["reduction"], level: 1 },
  { id: "s004", transcript: "Do you want me to pick it up?", tts: true, topic: "daily", tags: ["first_word", "linking"], level: 1 },
  { id: "s005", transcript: "Could you send it to me again?", tts: true, topic: "work", tags: ["first_word"], level: 1 },
  { id: "s006", transcript: "I didn't catch what you said.", tts: true, topic: "small_talk", tags: ["contraction"], level: 1 },
  { id: "s007", transcript: "Let me check real quick.", tts: true, topic: "customer_service", tags: ["reduction", "first_word"], level: 1 },
  { id: "s008", transcript: "You probably don't need to worry about it.", tts: true, topic: "daily", tags: ["contraction", "linking"], level: 2 },
  { id: "s009", transcript: "I thought you said you were coming.", tts: true, topic: "small_talk", tags: ["linking"], level: 2 },
  { id: "s010", transcript: "Have you ever been there before?", tts: true, topic: "travel", tags: ["first_word", "linking"], level: 1 },
  { id: "s011", transcript: "Can you walk me through it?", tts: true, topic: "work", tags: ["first_word", "linking"], level: 1 },
  { id: "s012", transcript: "Sorry, you're breaking up.", tts: true, topic: "phone", tags: ["contraction"], level: 1 },
  { id: "s013", transcript: "Are you still working on that?", tts: true, topic: "work", tags: ["first_word"], level: 1 },
  { id: "s014", transcript: "Do you have a rewards account?", tts: true, topic: "shopping", tags: ["first_word"], level: 1 },
  { id: "s015", transcript: "How long has this been going on?", tts: true, topic: "doctor", tags: ["first_word", "linking"], level: 2 },
  { id: "s016", transcript: "Would you mind holding for a second?", tts: true, topic: "customer_service", tags: ["first_word"], level: 1 },
  { id: "s017", transcript: "I'll be right with you.", tts: true, topic: "customer_service", tags: ["contraction", "linking"], level: 1 },
  { id: "s018", transcript: "Let me get back to you on that.", tts: true, topic: "work", tags: ["reduction", "first_word"], level: 2 },
  { id: "s019", transcript: "Do you want me to grab you something?", tts: true, topic: "daily", tags: ["first_word", "reduction"], level: 2 },
  { id: "s020", transcript: "It's kind of a long story.", tts: true, topic: "small_talk", tags: ["reduction", "contraction"], level: 1 },
  { id: "s021", transcript: "I'm not sure that's gonna work.", tts: true, topic: "work", tags: ["reduction", "contraction"], level: 2 },
  { id: "s022", transcript: "Can I get you anything else?", tts: true, topic: "restaurant", tags: ["first_word", "linking"], level: 1 },
  { id: "s023", transcript: "How's it going so far?", tts: true, topic: "small_talk", tags: ["contraction", "linking"], level: 1 },
  { id: "s024", transcript: "Did you have any trouble finding us?", tts: true, topic: "appointments", tags: ["first_word", "linking"], level: 2 },
  { id: "s025", transcript: "You should've told me earlier.", tts: true, topic: "daily", tags: ["reduction", "contraction"], level: 2 },
];
