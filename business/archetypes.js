import { CATEGORIES } from "./categories.js";

export const ARCHETYPES = {
  protection: { id: "protection", label: "Protection" },
  relief: { id: "relief", label: "Relief" },
  confidence: { id: "confidence", label: "Confidence" },
  aspiration: { id: "aspiration", label: "Aspiration" },
  experience: { id: "experience", label: "Experience" },
};

export const ARCHETYPE_MAP = Object.freeze(
  CATEGORIES.reduce((map, category) => {
    map[category.id] = category.archetype;
    return map;
  }, {})
);

const PHRASE_BANKS = {
  protection: {
    heroHeadlines: [
      "You deserve to feel at ease in the place you count on.",
      "A problem can wait. Your peace of mind should not.",
      "You should not have to wonder what might go wrong next.",
    ],
    heroSubheadlines: [
      "{name} helps with {need}{areaClause}. Tell us what is happening, and we will help you choose the next step.",
      "When something feels wrong, you want clear answers. {name} is here to help{areaClause}.",
      "Start with a simple phone call. {name} will listen, explain your options, and help you move forward{areaClause}.",
    ],
    problem: [
      "Right now, {need} is taking up space in your thoughts. Something is not working, or something does not feel safe, and you want it settled.",
      "You have a problem that will not fix itself. It may be small, or it may be the kind of thing you notice every time you walk through the door.",
      "You did not plan to spend today worrying about {need}. You just want the place you rely on to feel solid again.",
    ],
    recognition: [
      "You have already tried the obvious things. You have checked, searched, and maybe called around. What you want now is a straight answer.",
      "You notice it most when the house is quiet. You run through the possibilities in your head, but guessing only adds to the worry.",
      "You are not looking for a lecture or a sales pitch. You want to know what is wrong, what can be done, and what comes next.",
    ],
    guide: [
      "{name} steps in with steady hands and plain language. We start by listening to what you have noticed, then we explain what we see.",
      "At {name}, the first job is to understand your situation. We ask questions, share what we find, and help you decide without pressure.",
      "That is where {name} comes in. We bring practical experience to the table and walk through your choices one step at a time.",
    ],
    transformation: [
      "Then the weight lifts. You know what is happening, you know your options, and you can make a choice with confidence.",
      "The goal is simple: a place that works the way it should, and a mind that can rest. You get to stop wondering and start getting on with your day.",
      "Once the work is clear, so is the path forward. You can breathe again, because the problem is being handled by someone who shows up.",
    ],
    pullQuotes: [
      "Peace of mind is not a luxury. It is the point.",
      "Care starts with listening, then showing up with steady hands.",
      "A safe place begins with clear answers.",
    ],
    serviceDescriptions: [
      "{title} is one of the services offered by {name}. Call to describe what you need, and we will help you understand the next step.",
      "Need help with {title}? {name} can talk through your situation and explain how to get started.",
    ],
    ctaClosings: [
      "You do not need to have every detail worked out. Call {name}, tell us what you need, and we will help you take the next step.",
    ],
  },
  relief: {
    heroHeadlines: [
      "You have enough on your plate. Let the space around you feel lighter.",
      "A fresh start begins when someone else carries part of the load.",
      "You deserve to come home to a place that feels like a breath of fresh air.",
    ],
    heroSubheadlines: [
      "{name} helps with {need}{areaClause}. Tell us what you would like to change, and we will help you make a plan.",
      "You do not have to do it all yourself. {name} is ready to help{areaClause}.",
      "One phone call can make the list feel shorter. {name} offers {need} with care and clear communication{areaClause}.",
    ],
    problem: [
      "Right now, {need} sits at the end of a long list. You keep meaning to deal with it, but the week gets away from you.",
      "You walk past the same mess or the same tired corner every day. It is not the biggest problem in your life, but it quietly wears you down.",
      "You want your surroundings to feel calm and cared for. Instead, there is a job you keep moving to next weekend.",
    ],
    recognition: [
      "You have tried to fit it in between everything else. You have the ideas, maybe even the supplies, but not the time or the energy.",
      "You want someone who will show up when they say they will and treat your space with respect. That should not feel like too much to ask.",
      "You are ready to stop feeling behind. You want the job done well, without having to explain it twice or chase anyone down.",
    ],
    guide: [
      "{name} takes the task off your shoulders. We listen to what you want, look at what is needed, and agree on a clear plan before we begin.",
      "At {name}, we make the process easy to follow. You tell us what matters to you, and we handle the details with care.",
      "That is what {name} is here for. We bring the time, tools, and attention, and you keep your weekend.",
    ],
    transformation: [
      "Then the space opens up. You notice the difference the moment you walk in, and you have one less thing to carry in your head.",
      "The list gets shorter, the room feels lighter, and you get to enjoy the place again. That is the real result.",
      "You get your time back and a space that feels like yours. The job is finished, and you can finally stop thinking about it.",
    ],
    pullQuotes: [
      "A lighter space leaves room for a lighter day.",
      "Care is in the details you no longer have to carry.",
      "You deserve a place that feels like a fresh start.",
    ],
    serviceDescriptions: [
      "{title} is part of what {name} offers. Call or email to tell us what you have in mind, and we will help you make a plan.",
      "Interested in {title}? {name} will listen to what you need and explain how the work can be done.",
    ],
    ctaClosings: [
      "You do not have to figure it all out today. Call {name}, tell us what you would like to change, and we will help you take the next step.",
    ],
  },
  confidence: {
    heroHeadlines: [
      "You want to feel sure about the choice you make.",
      "The right answer starts with a guide you can trust.",
      "You deserve clear guidance and work you can stand behind.",
    ],
    heroSubheadlines: [
      "{name} helps with {need}{areaClause}. Tell us what you are facing, and we will explain your options in plain language.",
      "You want to understand before you decide. {name} is here to help{areaClause}.",
      "Bring your questions. {name} offers {need} with clear communication and a steady approach{areaClause}.",
    ],
    problem: [
      "Right now, {need} feels like a decision with too many unknowns. You want to do the right thing, but you are not sure what that looks like.",
      "You have questions and not enough straight answers. The more you search, the more the options blur together.",
      "You are facing {need}, and the stakes feel personal. You want to make a choice you will feel good about later.",
    ],
    recognition: [
      "You have read the fine print, asked around, and compared what you could find. What you need now is someone who will tell you plainly what matters.",
      "You do not want to be rushed or talked down to. You want to understand the why behind the recommendation.",
      "You know that a quick answer is not always the right one. You are looking for careful judgment and a clear explanation.",
    ],
    guide: [
      "{name} starts with your questions. We look at the full picture, explain what we see, and lay out your options so you can choose with confidence.",
      "At {name}, the approach is simple: listen carefully, assess honestly, and explain clearly. You stay in the driver's seat.",
      "That is where {name} helps. We bring experience and a calm process, so you can move forward without second-guessing every step.",
    ],
    transformation: [
      "Then the fog clears. You understand your choices, you know what to expect, and you can act with confidence.",
      "The decision becomes simpler when someone explains it well. You leave with a plan that makes sense and the assurance that you were heard.",
      "You move forward with a clear head. Not because someone made the choice for you, but because you finally had the information you needed.",
    ],
    pullQuotes: [
      "Confidence grows when someone takes the time to explain.",
      "Good guidance leaves you with clearer choices, not more pressure.",
      "You deserve to understand the decision you are making.",
    ],
    serviceDescriptions: [
      "{title} is one of the services offered by {name}. Call or email to share your situation and ask what comes next.",
      "Have a question about {title}? {name} will explain the options and help you decide what fits your needs.",
    ],
    ctaClosings: [
      "You do not need to have every answer before you call. Reach out to {name}, ask your questions, and take the next step with clear information.",
    ],
  },
  aspiration: {
    heroHeadlines: [
      "The person you are becoming is worth investing in.",
      "Small steps, done with care, can change how you feel each day.",
      "You deserve a routine that meets you where you are and helps you move forward.",
    ],
    heroSubheadlines: [
      "{name} helps with {need}{areaClause}. Tell us what you want to feel or achieve, and we will help you find a starting point.",
      "Your goals are yours. {name} is here to support them{areaClause}.",
      "Begin where you are. {name} offers {need} with a calm, personal approach{areaClause}.",
    ],
    problem: [
      "Right now, {need} feels like something you keep saving for later. You want to feel better, stronger, or more at ease, but the days fill up fast.",
      "You have tried to build a routine on your own. Some weeks go well. Then life happens, and you start again from zero.",
      "You carry a quiet wish to feel more like yourself. You are just not sure which step to take first.",
    ],
    recognition: [
      "You do not need a perfect plan. You need a place to begin and someone who will meet you without judgment.",
      "You have compared programs and read advice until it all sounded the same. What you want is something that fits your real life.",
      "You are ready to stop waiting for the right moment. You want steady support and room to go at your own pace.",
    ],
    guide: [
      "{name} starts by listening. We talk about where you are now and what you would like to feel, then shape a path that fits you.",
      "At {name}, progress is personal. We offer guidance, encouragement, and honest feedback without pressure or comparison.",
      "That is where {name} comes in. We help you turn a broad wish into small, clear steps you can actually keep.",
    ],
    transformation: [
      "Then you start to notice. You have more energy, more ease, or a little more trust in yourself. The change is yours, and it shows.",
      "The goal is not perfection. It is feeling more at home in your body and your days, one steady choice at a time.",
      "You begin to look forward to the routine that once felt hard. You are not just working toward a goal. You are building a way to feel.",
    ],
    pullQuotes: [
      "You do not have to be perfect to begin. You only have to begin.",
      "Progress that fits your life is progress that lasts.",
      "Care for yourself is not a reward. It is a practice.",
    ],
    serviceDescriptions: [
      "{title} is one of the offerings at {name}. Call or email to share your goals and ask how to get started.",
      "Curious about {title}? {name} will talk through what you want and help you choose a first step.",
    ],
    ctaClosings: [
      "Your next step does not have to be big. Call {name}, share what you are hoping for, and we will help you find a place to begin.",
    ],
  },
  experience: {
    heroHeadlines: [
      "Some of the best moments begin around a table.",
      "You deserve a place where the pace slows and the details feel considered.",
      "A good meal can turn an ordinary day into something you remember.",
    ],
    heroSubheadlines: [
      "{name} brings people together{areaClause}. Come as you are, and let us take care of the rest.",
      "Whether it is a quick bite or a long visit, {name} is ready to welcome you{areaClause}.",
      "Good food, a warm welcome, and time to enjoy both. That is what {name} offers{areaClause}.",
    ],
    problem: [
      "Right now, you are tired of deciding where to go. You want a place that feels easy, welcoming, and worth your time.",
      "The week has been long. You want a meal that feels like a pause, not another thing to plan.",
      "You are looking for somewhere to gather with people you care about, where nobody has to settle for the safe option.",
    ],
    recognition: [
      "You know the difference between eating in a hurry and actually enjoying a meal. You are ready for the second kind.",
      "You want a spot that works for a weeknight bite and a slow afternoon. Somewhere that feels cared for without feeling stiff.",
      "You have tried the usual places. What you want is a little warmth, a little discovery, and a reason to come back.",
    ],
    guide: [
      "{name} sets the table and welcomes you in. We pay attention to the details that make it easy to relax and enjoy the moment.",
      "At {name}, hospitality starts with a warm hello. From the first question to the last bite, we want you to feel looked after.",
      "That is what {name} is here for: good food, a comfortable room, and the kind of welcome that makes you want to linger.",
    ],
    transformation: [
      "Then the evening belongs to you. The conversation flows, the plates are shared, and the hurry of the week fades into the background.",
      "You leave with a full table behind you and a good memory to carry home. The best part is how simple it felt.",
      "For a little while, everything slows down. You are not planning the next thing. You are simply enjoying this one.",
    ],
    pullQuotes: [
      "The table is where the day slows down.",
      "Good food is better when it comes with a warm welcome.",
      "The moments around a meal are worth taking your time with.",
    ],
    serviceDescriptions: [
      "{title} is on offer at {name}. Call or email to ask about today's details and plan your visit.",
      "Thinking about {title}? {name} is happy to answer your questions so you know what to expect.",
    ],
    ctaClosings: [
      "When you are ready, call {name}. We will be glad to help you plan your visit and make room for you at the table.",
    ],
  },
};

const NEED_PHRASES = {
  plumber: "plumbing",
  electrician: "electrical work",
  hvac: "heating and cooling",
  locksmith: "locksmith help",
  "pest-control": "pest control",
  cleaning: "cleaning",
  landscaping: "landscaping",
  "auto-repair": "auto repair",
  dental: "dental care",
  legal: "legal guidance",
  "personal-training": "personal training",
  "spa-wellness": "spa and wellness care",
  restaurant: "dining",
};

export function getArchetype(categoryId) {
  const id = ARCHETYPE_MAP[categoryId] || "protection";
  return ARCHETYPES[id];
}

export function getArchetypeForId(archetypeId) {
  return ARCHETYPES[archetypeId] || ARCHETYPES.protection;
}

export function getPhraseBank(archetypeId) {
  return PHRASE_BANKS[archetypeId] || PHRASE_BANKS.protection;
}

export function getNeedPhrase(categoryId) {
  return NEED_PHRASES[categoryId] || "your needs";
}
