// Shared wording keeps the saved brief and staff copy in sync.
export const concerns = ["Someone says I snore", "I wake up tired", "My jaw hurts", "I have a sleep apnea diagnosis"];
export const frequencies = ["Occasionally", "A few times a week", "Most days or nights", "I'm not sure"];
export const breathing = ["Pauses or gasping noticed", "Neither noticed", "I'm not sure"];
export const locations = ["Left side", "Right side", "Both sides", "Hard to pinpoint"];
export const timings = ["On waking", "While chewing", "Later in the day", "It varies"];
export const windows = ["Any office hours", "Morning", "Afternoon"];
export const hasSleep = (selected) => selected.some(item => item !== concerns[2]);

export function visitBrief(answers) {
  const notes = [
    ["What I’ve noticed", answers.concerns.join(" · ")],
    ["How often it bothers me", answers.frequency],
  ];
  if (answers.breathing) notes.push(["What someone has observed during sleep", answers.breathing]);
  if (answers.location) notes.push(["Jaw discomfort", answers.location], ["When I feel it", answers.timing]);
  notes.push(["What I want help with", answers.goal]);
  const questions = [];
  if (answers.location) questions.push("What would you check to understand my jaw discomfort?");
  if (answers.concerns.includes(concerns[3])) questions.push("What should I bring from my sleep clinician to discuss dental options?");
  else if (hasSleep(answers.concerns)) questions.push("Should I discuss a sleep evaluation with my medical provider?");
  const guidance = answers.breathing === breathing[0] ? "Tell your medical provider about the breathing pauses or gasping. They can assess whether you need a sleep study." : "";
  return { notes, questions, guidance };
}
