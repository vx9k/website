// Everything the page says, in one place. Every claim is checkable against
// vx's GitHub profile and public repos, or came from vx. By vx's choice the
// page names no location and lists no projects: the work is on GitHub, and
// the page shows only its totals (src/data/github.json).

export const site = {
  url: "https://kthread.dev",
  name: "vx",
  title: "vx",
  description: "vx: C, x86 Assembly, Python, TypeScript, networking and the web. All of my work is public on GitHub.",
  github: "https://github.com/vx9k",
  // vx's X account, linked from the GitHub profile.
  x: "https://x.com/vx9000k",
  source: "https://github.com/vx9k/website",
};

// No role and no statement, by vx's choice: the wall carries the name and
// the status, and nothing else.
export const intro = {
  name: "VX",
  // vx's GitHub profile is marked available for hire.
  status: "Open to work",
};

// The four doors on the ground floor. Work goes to GitHub; the others open
// their dialogs. `spec` is each one's line of copy, used in the dialogs and
// the Markdown; the figure on each door is filled in by page.tsx from the
// GitHub data and the lists below.
export const doors = {
  work: { spec: "All of my work is public on GitHub." },
  repos: { spec: "Totals and languages, read from GitHub every day." },
  skills: { spec: "Everything I work with, by group." },
  contact: { spec: "I’m open to work. Write to me by email." },
} as const;

// vx's own list. Don't add skills vx hasn't named.
export const skills = [
  { group: "Languages", items: ["C", "x86 Assembly", "Python", "JavaScript", "TypeScript"] },
  { group: "Web", items: ["HTML", "CSS", "Next.js", "Node.js"] },
  { group: "Networking", items: ["L2 and L3: data link, network", "L4: transport", "L6 and L7: presentation, application", "nftables", "nginx"] },
  { group: "AI", items: ["How LLMs work", "Working with AI"] },
];

// The skills as names, for the share image's description, the JSON-LD and
// the Markdown: every item of vx's list that's a name, as written. The
// networking layers and the AI lines are sentences; they stay in the Skills
// dialog.
export const showcase = skills
  .filter((g) => g.group !== "AI")
  .flatMap((g) => g.items)
  .filter((item) => !item.includes(":"));

export const contact = {
  heading: "I’m open to work.",
  body: "Write to me by email. All of my work is public on GitHub.",
  // vx's own address, published at vx's request.
  email: "dev@kthread.dev",
};

// The bays and dialogs, in order. Ids double as dialog ids.
export const sections = [
  { id: "work", title: "Work" },
  { id: "repos", title: "Repositories" },
  { id: "skills", title: "Skills" },
  { id: "contact", title: "Contact" },
] as const;

export const title = (id: (typeof sections)[number]["id"]) => sections.find((s) => s.id === id)!.title;

/** "https://github.com/vx9k" as "github.com/vx9k", for link text. */
export const bare = (url: string) => url.replace(/^https?:\/\//, "");
