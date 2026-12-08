// Everything the page says, in one place. Every claim is checkable against
// vx's GitHub profile and public repos, or came from vx. By vx's choice the
// page names no location and lists no projects: the work is on GitHub, and
// the page shows only its totals (src/data/github.json).

export const site = {
  url: "https://kthread.dev",
  name: "vx",
  title: "vx, software engineer",
  description: "vx, software engineer. I build my own tools, from the init system to the terminal I use every day. All of my work is public on GitHub.",
  github: "https://github.com/vx9k",
  // vx's X account, linked from the GitHub profile.
  x: "https://x.com/vx9000k",
  source: "https://github.com/vx9k/website",
};

export const intro = {
  // The hero: the name as the beam, the role under it. The only place the
  // page says "software engineer".
  name: "VX",
  role: "Software engineer",
  // vx's GitHub profile is marked available for hire.
  status: "Open to work",
  // vx's words.
  lede: "I build my own tools, from the init system to the terminal I use every day.",
};

// The one slab of work: a link to the repositories, with GitHub's totals.
export const work = {
  title: "Work",
  line: "All of my work is public on GitHub.",
};

// vx's own list. Don't add skills vx hasn't named.
export const skills = [
  { group: "Languages", items: ["C", "x86 Assembly", "Python", "JavaScript", "TypeScript"] },
  { group: "Web", items: ["HTML", "CSS", "Next.js", "Node.js"] },
  { group: "Networking", items: ["L2 and L3: data link, network", "L4: transport", "L6 and L7: presentation, application", "nftables", "nginx"] },
  { group: "AI", items: ["How LLMs work", "Working with AI"] },
];

export const contact = {
  heading: "I’m open to work.",
  body: "Write to me by email. All of my work is public on GitHub.",
  // vx's own address, published at vx's request.
  email: "dev@kthread.dev",
};

// The page's sections and dialogs, in order. Ids double as URL fragments
// and dialog ids.
export const sections = [
  { id: "work", title: "Work" },
  { id: "repos", title: "Repositories" },
  { id: "skills", title: "Skills" },
  { id: "contact", title: "Contact" },
] as const;

export const title = (id: (typeof sections)[number]["id"]) => sections.find((s) => s.id === id)!.title;

/** "https://github.com/vx9k" as "github.com/vx9k", for link text. */
export const bare = (url: string) => url.replace(/^https?:\/\//, "");
