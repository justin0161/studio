// What Maxxe says at the top of the dashboard: a different, friendly line every day.
// No promises, no made-up numbers: just a warm hello and a nudge to ask for help.

export const GREETINGS = [
  "Hi! Hope you have a brilliant day.",
  "Morning sunshine! Anything I can tweak for you today?",
  "Fancy a fresh new photo on your homepage? Just ask.",
  "You're doing great. Your website and I are right here.",
  "Cup of tea first, then let's make something lovely.",
  "Need a new page? I can build one in a minute.",
  "Hello again! It's always nice to see you.",
  "Small changes add up. What shall we polish today?",
  "Tip: a clear phone number at the top wins more calls.",
  "Hope today's full of happy customers!",
  "I've got my builder's cap on. Ready when you are.",
  "Want your headline to really pop? Let's give it a go.",
  "Friday feeling or not, I'm here to help.",
  "Fancy writing a quick blog post together?",
  "You run the business, I'll handle the website bits.",
  "New offer or opening hours? Tell me and I'll add them.",
  "Hi there! Wishing you a calm and productive day.",
  "Let's make your website feel even more like you.",
  "Got a question about your website? Ask away.",
  "Here's to a great day ahead. You've got this!",
  "Fancy a new colour scheme? I love a makeover.",
  "Reviews build trust. Want me to add a reviews section?",
  "Hello! I tidied my desk, so I'm extra ready to help.",
  "Rainy or sunny, your website's always open.",
  "Want me to check your page titles for Google?",
  "Every day's a good day to make a small improvement.",
  "Hi! Shall we add a few photos of your work?",
  "Have a brill day! I'll be right here if you need me.",
  "Ideas welcome, big or small. Just type them in.",
  "Fancy a faster way to get enquiries? Let's add a clear button.",
  "Good to see you! What's on the list today?",
  "Big news to share? I'll pop it on your homepage.",
  "Hope your coffee's strong and your day goes smoothly.",
  "Let's give your visitors a great first impression.",
  "Remember: you can change anything just by asking me.",
  "Hi! I've been practising my design skills. Try me.",
  "Wishing you lots of lovely new customers this week.",
  "A short, friendly 'About us' goes a long way. Want help?",
  "Fresh day, fresh ideas. What shall we build?",
  "You're the boss. Tell me what you'd like changed.",
] as const;

/** Today's line, the same all day for everyone, a different one tomorrow. */
export function greetingFor(date: Date) {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 864e5);
  return GREETINGS[((day % GREETINGS.length) + GREETINGS.length) % GREETINGS.length];
}
