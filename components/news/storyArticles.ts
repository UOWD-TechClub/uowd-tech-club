// The full write-up behind each card in the "More stories" grid, keyed by the
// story's slug (see MORE_STORIES in ./newsContent). A story page shows its
// sections in order, with a table of contents built from their titles.

export type StoryBlock =
  | { kind: "text"; text: string }
  /** A photo shown wide: the story's own (its card photo), or one added in the story with its own `src` and `alt`. */
  | { kind: "photo"; src?: string; alt?: string }
  /** Terminal commands; the first word of each line is highlighted. */
  | { kind: "code"; lines: readonly string[] };

export type StorySection = {
  /** The section's anchor, for the table of contents. */
  id: string;
  title: string;
  blocks: readonly StoryBlock[];
};

export type StoryArticle = {
  author: string;
  /** CSS object-position for the wide photo, when the card's crop does not suit it. */
  photoPosition?: string;
  intro: string;
  sections: readonly StorySection[];
};

export const STORY_ARTICLES: Readonly<Record<string, StoryArticle>> = {
  "git-github-workshop": {
    author: "Programming team",
    photoPosition: "center 27%",
    intro:
      "UOWD Tech Club recently hosted a hands-on workshop on Git and GitHub, introducing members to the essential tools and workflows used in real-world software development. The session gave students a clear, practical understanding of version control and how to use GitHub to collaborate on projects effectively.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "The workshop began with the big picture: what version control is and why it matters. Members learned how Git helps track changes, keep projects organized, and let multiple people work on the same codebase without getting in each other’s way.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "branches",
        title: "Branches",
        blocks: [
          {
            kind: "text",
            text: "Next, students explored branches, learning how to create a separate workspace for new features or experiments. They saw how branches make it easy to try ideas, iterate safely, and keep the main project stable.",
          },
        ],
      },
      {
        id: "commits",
        title: "Commits",
        blocks: [
          {
            kind: "text",
            text: "The session then covered commits, the way to save progress in small, meaningful steps. Members practiced making clear commit messages that describe what changed and why, building a clean and useful project history.",
          },
        ],
      },
      {
        id: "pull-requests",
        title: "Pull requests",
        blocks: [
          {
            kind: "text",
            text: "Finally, students learned about pull requests, the GitHub workflow for proposing, reviewing, and merging changes. The workshop showed how pull requests enable team collaboration, including discussing updates, giving feedback, and keeping code quality high.",
          },
          {
            kind: "code",
            lines: [
              "git checkout -b feature/my-first-pr",
              'git commit -m "add my name"',
              "git push origin feature/my-first-pr",
            ],
          },
        ],
      },
      {
        id: "whats-next",
        title: "What’s next",
        blocks: [
          {
            kind: "text",
            text: "By the end of the workshop, members had a solid, beginner-friendly understanding of Git and GitHub, from tracking changes and working with branches to writing commits and opening pull requests. It was a practical, hands-on session that built confidence and gave students the skills to collaborate on future projects, hackathons, and club initiatives.",
          },
        ],
      },
    ],
  },

  "vibe-coding-workshop": {
    author: "AI team",
    intro:
      "UOWD Tech Club hosted a Vibe Coding workshop on a different way to build: describing an idea in plain language and letting AI write a first draft of the code. The session gave members a practical feel for AI-assisted development and where it fits into how they work.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "The workshop opened with the idea behind vibe coding: start from what you want to make, not from syntax. Members saw how a clear description can become a working starting point in minutes, and why that starting point still needs a developer’s judgement.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "from-idea-to-prompt",
        title: "From idea to prompt",
        blocks: [
          {
            kind: "text",
            text: "Each member began with a small idea of their own and described it as a prompt. They learned that the more specific the description, the closer the first result lands, and how context and examples change what comes back.",
          },
        ],
      },
      {
        id: "shaping-the-code",
        title: "Shaping the code",
        blocks: [
          {
            kind: "text",
            text: "With a first version on screen, members experimented with the AI-generated code: asking for changes, fixing what broke and building on what worked. They practised reading the code closely enough to understand it before keeping it.",
          },
        ],
      },
      {
        id: "where-ai-fits",
        title: "Where AI fits",
        blocks: [
          {
            kind: "text",
            text: "The session closed on the bigger question of where AI belongs in a developer’s process: what it speeds up, where it still needs a person in the loop, and how to keep learning the fundamentals while building with it.",
          },
        ],
      },
    ],
  },

  "uowd-capture-the-flag": {
    author: "Cyber team",
    intro:
      "UOWD hosted its first Capture the Flag: a four-hour, on-campus cybersecurity competition run in partnership with DEF-X and HackTheBox. It was a milestone for the club, and a first taste of competitive security for many of the players.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "A Capture the Flag turns security skills into a game. Teams work through a set of challenges, each hiding a flag to find and submit for points, while the scoreboard moves as the clock runs down.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "the-partners",
        title: "The partners",
        blocks: [
          {
            kind: "text",
            text: "The competition was run in partnership with DEF-X and HackTheBox. Their support meant players faced the kind of challenges used in security competitions around the world.",
          },
        ],
      },
      {
        id: "four-hours",
        title: "Four hours",
        blocks: [
          {
            kind: "text",
            text: "Over four hours, teams split up problems, compared notes and decided when to move on from a flag that would not give. It tested teamwork and time management as much as technical skill.",
          },
        ],
      },
      {
        id: "whats-next",
        title: "What’s next",
        blocks: [
          {
            kind: "text",
            text: "The first UOWD CTF set a starting point for competitive cybersecurity at the club, and gave the members who took part experience to build on in future workshops and competitions.",
          },
        ],
      },
    ],
  },

  "mcp-build-series": {
    author: "AI team",
    intro:
      "The MCP Build Series ran over two days: a day exploring the Model Context Protocol and agentic logic, followed by a next-day competition judged by professors.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "Day one introduced MCP, the Model Context Protocol: a standard way for AI models to connect to tools and data. Members looked at how agentic logic lets a model decide which tool to use and when, and how the pieces fit together in a working build.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "the-competition",
        title: "The competition",
        blocks: [
          {
            kind: "text",
            text: "On day two, members put the ideas to work, building with MCP and agentic logic against the clock.",
          },
        ],
      },
      {
        id: "judged-by-professors",
        title: "Judged by professors",
        blocks: [
          {
            kind: "text",
            text: "Professors judged the builds, giving members direct feedback from faculty on their ideas, their approach and how well their projects came together.",
          },
        ],
      },
    ],
  },

  "odoo-series": {
    author: "Events team",
    intro:
      "The Odoo Series was a run of five online workshops leading to a hackathon-style competition, in collaboration with Engineers Australia and Odoo.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "Odoo is a suite of business applications that companies use to run everything from sales to inventory. The series introduced members to the platform one workshop at a time.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "five-workshops",
        title: "Five workshops",
        blocks: [
          {
            kind: "text",
            text: "Across five online workshops, members built up their understanding of Odoo step by step, with each session preparing them for the next.",
          },
        ],
      },
      {
        id: "the-competition",
        title: "The competition",
        blocks: [
          {
            kind: "text",
            text: "The series ended in a hackathon-style competition, where members put everything they had learned to work.",
          },
        ],
      },
      {
        id: "the-partners",
        title: "The partners",
        blocks: [
          {
            kind: "text",
            text: "The series was a collaboration with Engineers Australia and Odoo, connecting members with the people behind the platform and the wider engineering community.",
          },
        ],
      },
    ],
  },

  "find-the-hacker-osint": {
    author: "Cyber team",
    intro:
      "Find the Hacker was an online workshop in open-source intelligence, or OSINT. Members followed a trail of public information to track down a fictional hacker, the way a digital investigator would.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "OSINT is the practice of gathering intelligence from publicly available sources. The workshop showed how much can be learned from what people and organisations leave in the open, and why that matters for security.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "the-investigation",
        title: "The investigation",
        blocks: [
          {
            kind: "text",
            text: "Members were given a case: a fictional hacker to identify. Using open-source intelligence tools, they followed the clues from one source to the next and pieced together who was behind it.",
          },
        ],
      },
      {
        id: "using-it-responsibly",
        title: "Using it responsibly",
        blocks: [
          {
            kind: "text",
            text: "The session also covered the responsibility that comes with these skills. OSINT is used to protect people and systems, and the same techniques demand care and ethics.",
          },
        ],
      },
    ],
  },

  "among-us-irl": {
    author: "Events team",
    intro:
      "The club turned Among Us into a real-life game: three hours of tasks, impostors and eliminations, with a phone app running the game.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "Players were secretly split into crewmates and impostors. Crewmates raced to finish their tasks, while impostors tried to eliminate them without being caught.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "the-app",
        title: "The app",
        blocks: [
          {
            kind: "text",
            text: "A phone app ran the game, handing out tasks and keeping track of eliminations, so players could focus on playing and on working out who to trust.",
          },
        ],
      },
      {
        id: "three-hours",
        title: "Three hours",
        blocks: [
          {
            kind: "text",
            text: "Over three hours, the game turned into an evening of suspicion, alibis and close calls, and a chance for members to meet outside the workshops.",
          },
        ],
      },
    ],
  },

  "agentic-ai-workshop": {
    author: "AI team",
    intro:
      "The Agentic AI workshop introduced members to AI agents: systems that can think, plan and act towards a goal. Members built agents step by step while learning how their architecture fits together.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "The session started with what makes an agent different from a chatbot. Instead of only answering, an agent can break a goal into steps, choose the tools it needs and act on the results.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "the-architecture",
        title: "The architecture",
        blocks: [
          {
            kind: "text",
            text: "Members looked at the parts of an agent and how they work together: the model that reasons, the tools it can call, and the loop that lets it plan, act and check its progress.",
          },
        ],
      },
      {
        id: "step-by-step",
        title: "Step by step",
        blocks: [
          {
            kind: "text",
            text: "With the architecture in place, members built their own agents one step at a time, testing each piece before adding the next.",
          },
        ],
      },
    ],
  },

  "python-bootcamp": {
    author: "Programming team",
    intro:
      "The Python Bootcamp gave members a hands-on start in one of the most approachable programming languages, from its syntax and operations to the fundamentals every program builds on.",
    sections: [
      {
        id: "overview",
        title: "Overview",
        blocks: [
          {
            kind: "text",
            text: "The bootcamp was built around practice. Every idea was introduced with an example and then tried live, so members wrote and ran code from the start.",
          },
          { kind: "photo" },
        ],
      },
      {
        id: "syntax",
        title: "Syntax",
        blocks: [
          {
            kind: "text",
            text: "Members started with how Python reads: indentation, variables and the shape of a simple program, and why its syntax is often a beginner’s first choice.",
          },
        ],
      },
      {
        id: "operations",
        title: "Operations",
        blocks: [
          {
            kind: "text",
            text: "Next came operations: working with numbers and text, comparing values and combining them into expressions that do real work.",
          },
        ],
      },
      {
        id: "fundamentals",
        title: "Fundamentals",
        blocks: [
          {
            kind: "text",
            text: "The session closed on the fundamentals that every program builds on, giving members a base to carry into the club’s next programming workshops.",
          },
        ],
      },
    ],
  },
};
