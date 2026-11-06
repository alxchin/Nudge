// Scripted sessions for the landing-page demo. Each one plays out the same
// beats the real notebook will: you type, Nudge underlines the line it's
// reacting to, leaves a margin comment, then draws something inline.
//
// `mark` is the exact text inside `lines[mark.line]` that gets underlined.

export const SCENARIOS = [
  {
    id: "building",
    tab: "Building",
    instruction: "Ship login by Friday.",
    title: "Signup flow",
    lines: [
      "save the user's password in the users table",
      "then login just checks if it matches I think?",
    ],
    mark: { line: 1, text: "then login just checks if it matches I think?" },
    comment:
      "Hashed, right? Store only a hash: at login, hash what they typed and compare the two.",
    diagram: "hash",
  },
  {
    id: "leetcode",
    tab: "LeetCoding",
    instruction: "Interview prep. Hints only, no code.",
    title: "Two Sum",
    lines: [
      "loop through nums, if target - num is in a set we found it",
      "then just return the two numbers?",
    ],
    mark: { line: 1, text: "return the two numbers?" },
    comment:
      "Re-read what it returns: indices, not values. A set forgets where it saw each number. What could remember that?",
    diagram: "twoSum",
  },
  {
    id: "studying",
    tab: "Studying",
    instruction: "Physics midterm Monday.",
    title: "Forces on a ramp",
    lines: [
      "the block weighs mg so it pushes into the ramp with mg",
      "so friction is just μ·mg?",
    ],
    mark: { line: 1, text: "friction is just μ·mg?" },
    comment:
      "Only part of the weight presses into the ramp. Tilt your axes with the slope: which piece of mg points into the surface?",
    diagram: "ramp",
  },
  {
    id: "anything",
    tab: "Anything else",
    instruction: "Poke holes in my argument.",
    title: "Essay: social media",
    lines: [
      "teens who use social media more say they feel lonelier",
      "so social media causes loneliness?",
    ],
    mark: { line: 1, text: "causes loneliness?" },
    comment:
      "That shows they move together, not which way. Could lonely teens just scroll more? What study would tell the two apart?",
    diagram: "causation",
  },
];
