// The Flight Deck, course data (client-side metadata only).
//
// Six weeks, each an introduction plus three lessons: 24 videos, all paid.
// No playback IDs here; the server (api/video-library.js) holds those and
// gates them via api/video-token.js on the 'flight-deck' entitlement.
//
// Lesson IDs and durations MUST match api/video-library.js.

const FLIGHT_DECK = {
    title: 'The Flight Deck',
    blurb: 'Six weeks of AI doing real work in your own week. One practical task a week, always on your own work.',
    weeks: [
        { week: 1, title: "The Briefing Room", subtitle: "What AI is, and getting set up safely",
          task: "Set up one assistant properly and try a second for comparison. Ask each the same three questions from your own work and note which answers you would trust.",
          lessons: [
            { id: 'fd-w1-intro', title: "Introduction: The Briefing Room", duration: '2:13', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w1-l1', title: "A straight answer on what AI is", duration: '12:34', blurb: "What it is, what it is not, and how to tell the product from the sales talk." },
            { id: 'fd-w1-l2', title: "Choosing your assistant", duration: '16:41', blurb: "ChatGPT, Claude, Gemini and Copilot side by side. Free against paid. Why one you know well beats five you have signed up for." },
            { id: 'fd-w1-l3', title: "Safety before take-off", duration: '9:34', blurb: "Privacy settings, work accounts against personal ones, and the checks that stop a cloned voice or a faked invoice." },
          ] },
        { week: 2, title: "Clear Comms", subtitle: "Writing and everyday communication",
          task: "Pick the three kinds of email you write most often. Draft each with AI, edit until you would happily sign it, and time yourself against your usual way.",
          lessons: [
            { id: 'fd-w2-intro', title: "Introduction: Clear Comms", duration: '2:32', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w2-l1', title: "Email without the dread", duration: '18:02', blurb: "Replies, difficult messages and saying no politely. Showing the assistant how you write so it stops guessing." },
            { id: 'fd-w2-l2', title: "Documents from rough notes", duration: '22:04', blurb: "Proposals, reports, summaries and slides, built from your own files and dictated notes." },
            { id: 'fd-w2-l3', title: "Making it sound like you", duration: '13:30', blurb: "Tone, cutting the waffle, and the tell-tale signs of machine writing to take out before you send." },
          ] },
        { week: 3, title: "Reading the Weather", subtitle: "Research, and knowing your market",
          task: "Build a one-page picture of the competition in your own industry. Every claim on it must trace back to a source you opened and read.",
          lessons: [
            { id: 'fd-w3-intro', title: "Introduction: Reading the Weather", duration: '2:32', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w3-l1', title: "Research you can check", duration: '17:41', blurb: "Searching with sources, longer research reports, and a three-step habit for checking what comes back." },
            { id: 'fd-w3-l2', title: "Knowing your competitors", duration: '22:33', blurb: "Pricing, positioning and gaps, drawn from public information only." },
            { id: 'fd-w3-l3', title: "Making sense of your numbers", duration: '18:09', blurb: "Hand over a spreadsheet, ask questions in plain English, and check the sums. What not to upload." },
          ] },
        { week: 4, title: "Autopilot, Hands On", subtitle: "Getting routine work off your desk",
          task: "Change three things in your working week and run them for seven days. Write down how long each took before and after.",
          lessons: [
            { id: 'fd-w4-intro', title: "Introduction: Autopilot, Hands On", duration: '2:08', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w4-l1', title: "Finding the hours", duration: '16:29', blurb: "Mapping a real week. The repeat jobs that hand over well, and the ones that only look as if they do." },
            { id: 'fd-w4-l2', title: "Meetings and projects", duration: '21:08', blurb: "Note-takers, action lists, project plans and progress reports. Asking permission before anything is recorded." },
            { id: 'fd-w4-l3', title: "Assistants that take actions", duration: '12:46', blurb: "Tools that file, book and fill in forms for you. What to allow, what to approve yourself, and how to switch it off." },
          ] },
        { week: 5, title: "Plotting the Course", subtitle: "Thinking through bigger decisions",
          task: "Take one real decision in front of you. Use AI to lay out the options, the risks and the case against your favourite. Then make the call yourself and note where you overruled it.",
          lessons: [
            { id: 'fd-w5-intro', title: "Introduction: Plotting the Course", duration: '2:30', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w5-l1', title: "Planning with a second opinion", duration: '21:04', blurb: "Strengths and weaknesses, options and plans. Getting the case against, not just agreement." },
            { id: 'fd-w5-l2', title: "Weighing a decision", duration: '17:40', blurb: "Costs, risks and payback. Checking the arithmetic, because AI can get sums wrong." },
            { id: 'fd-w5-l3', title: "\"What if\" planning", duration: '17:20', blurb: "Working through best case, worst case and likely case, with a fallback for each." },
          ] },
        { week: 6, title: "Bringing the Crew", subtitle: "Your team, your suppliers and staying current",
          task: "Write a one-page AI plan for your team: what you will use it for, what is off limits, who checks the work, and how you will know in three months whether it helped.",
          lessons: [
            { id: 'fd-w6-intro', title: "Introduction: Bringing the Crew", duration: '2:17', blurb: "Start here: what this week covers and why." },
            { id: 'fd-w6-l1', title: "AI in your line of work", duration: '27:23', blurb: "What is useful in your industry right now, what the rules ask of you, and how to question a supplier." },
            { id: 'fd-w6-l2', title: "Bringing your team with you", duration: '21:33', blurb: "House rules on one page, who checks what, and an honest conversation about jobs." },
            { id: 'fd-w6-l3', title: "Staying current without the noise", duration: '13:07', blurb: "Half an hour a month is enough. What to read, what to ignore, and how to try something new safely." },
          ] },
    ],
};

// Flat, ordered list of every lesson with its week attached, for the player.
const FLIGHT_DECK_ORDER = FLIGHT_DECK.weeks.flatMap(w =>
    w.lessons.map(l => ({ ...l, week: w.week, weekTitle: w.title })));
