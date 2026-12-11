// Shared wording keeps the saved brief and staff copy in sync.
export const concerns = ["Someone says I snore", "I wake up tired", "My jaw hurts", "I have a sleep apnea diagnosis"];
export const frequencies = ["Occasionally", "A few times a week", "Most days or nights", "I'm not sure"];
export const breathing = ["Pauses or gasping noticed", "Neither noticed", "I'm not sure"];
export const locations = ["Left side", "Right side", "Both sides", "Hard to pinpoint"];
export const timings = ["On waking", "While chewing", "Later in the day", "It varies"];
export const windows = ["Any office hours", "Morning", "Afternoon"];
export const hasSleep = (selected) => selected.some(item => item !== concerns[2]);

export const historyQuestions = [
  {key:"duration", label:"How long has this been bothering you?", note:"How long this has been happening", options:["Less than a month", "One to six months", "More than six months", "I’m not sure"]},
  {key:"daytime", group:"sleep", label:"When do you notice daytime sleepiness most?", note:"Daytime sleepiness", options:["During quiet activities", "During work or conversation", "Throughout the day", "I don’t notice daytime sleepiness"]},
  {key:"study", group:"sleep", label:"Have you had a sleep study?", note:"Sleep study history", options:["Yes, at home", "Yes, in a sleep center", "Scheduled or awaiting results", "No", "I’m not sure"]},
  {key:"jawImpact", group:"jaw", label:"What does your jaw discomfort make hardest?", note:"Effect on daily activities", options:["Eating or chewing", "Opening my mouth", "Talking or yawning", "Something else", "No change in my activities"]},
];
export function relevantHistory(selected) {
  return historyQuestions.filter(q => !q.group || (q.group === "sleep" ? hasSleep(selected) : selected.includes(concerns[2])));
}

export function visitBrief(answers) {
  const notes = [
    ["What I’ve noticed", answers.concerns.join(" · ")],
    ["How often it bothers me", answers.frequency],
  ];
  if (answers.breathing) notes.push(["What someone has observed during sleep", answers.breathing]);
  if (answers.location) notes.push(["Jaw discomfort", answers.location], ["When I feel it", answers.timing]);
  for (const q of relevantHistory(answers.concerns)) {
    if (answers[q.key]) notes.push([q.note, answers[q.key]]);
  }
  if (answers.priorCare) notes.push(["What I’ve tried and how it went", answers.priorCare]);
  notes.push(["What I want help with", answers.goal]);
  const questions = [];
  if (answers.location) questions.push("What would you check to understand my jaw discomfort?");
  if (answers.concerns.includes(concerns[3])) questions.push("What should I bring from my sleep clinician to discuss dental options?");
  else if (hasSleep(answers.concerns)) questions.push("Should I discuss a sleep evaluation with my medical provider?");
  const guidance = answers.breathing === breathing[0] ? "Tell your medical provider about the breathing pauses or gasping. They can assess whether you need a sleep study." : "";
  return { notes, questions, guidance };
}
