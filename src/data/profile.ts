// Single source of truth for the portfolio's content. The page sections and
// the in-browser assistant both read from here, so edit facts in this file
// only. Fields marked `private` are rendered on the page where they already
// appear but are never indexed by the assistant.

export interface LinkItem {
  label: string;
  href: string;
}

export interface SocialLink extends LinkItem {
  id: "github" | "linkedin" | "x" | "youtube" | "instagram";
  handle: string;
}

export type ProjectStatus = "live" | "in-development" | "learning";

export interface Project {
  id: string;
  title: string;
  category: string;
  stack: string[];
  image: string;
  alt?: string;
  link: string;
  status: ProjectStatus;
  period?: string;
  role?: string;
  /** Résumé-level detail. Indexed by the assistant, not shown on the card. */
  highlights?: string[];
  summary?: string;
  learned?: string[];
  limits?: string;
  /** Shown on the card only; never indexed. */
  demo?: { username: string; password: string };
  links?: LinkItem[];
  /** Whether the source is public (with its licence) or private. */
  repo?: { visibility: "public" | "private"; license?: string };
  /** False for projects that have no public deployment yet. */
  deployed?: boolean;
  /** Planned and not shipped. Always presented as planned, never as done. */
  planned?: string[];
}

export interface CareerEntry {
  id: string;
  title: string;
  role: string;
  when: string;
  description: string;
  projectId?: string;
  link?: string;
}

export interface Service {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

export interface SkillGroup {
  id: string;
  label: string;
  /** Core groups are the stack Devansh leads with; the rest are supporting. */
  core: boolean;
  items: string[];
}

export interface Education {
  id: string;
  institution: string;
  location: string;
  degree: string;
  period: string;
  detail?: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
}

export interface Achievement {
  id: string;
  title: string;
  detail: string;
}

/**
 * Free-form facts written to answer visitors' questions: what you're looking
 * for, availability, how you like to work. Indexed by the assistant; blank
 * entries are skipped. Tags help retrieval find a note by words it doesn't use.
 */
export interface Note {
  id: string;
  title: string;
  text: string;
  tags: string[];
}

export type Audience = "recruiter" | "engineer" | "founder" | "browsing";

export interface PitchConfig {
  label: string;
  projectIds: string[];
  skillGroupIds: string[];
  actions: ("resume" | "linkedin" | "github" | "contact" | "respond" | "work" | "match" | "tour" | `project:${string}`)[];
}

export interface TourStopConfig {
  id: string;
  /** DOM id of the section the stop points at. */
  targetId: string;
  title: string;
  kind: "intro" | "about" | "services" | "career" | "work" | "contact" | "respond";
}

export interface ProfileData {
  name: string;
  firstName: string;
  role: string;
  headline: string;
  location: string;
  hometown?: string;
  site: string;
  resume: string;
  about: string;
  services: Service[];
  career: CareerEntry[];
  projects: Project[];
  skills: SkillGroup[];
  education: Education[];
  certifications: Certification[];
  achievements: Achievement[];
  notes: Note[];
  contact: {
    /** Shown in the Contact section only; never indexed by the assistant. */
    email: { display: string; href: string; private: true };
    connect: LinkItem;
    focus: string[];
    socials: SocialLink[];
  };
  assistant: {
    pitches: Record<Audience, PitchConfig>;
    tour: TourStopConfig[];
  };
}

export const DEMO_PASSWORD_PLACEHOLDER = "DEMO_PASSWORD_HERE";

/** True for blank values and the placeholders used while a field is pending. */
export function isPlaceholder(value: string | undefined | null): boolean {
  if (!value) return true;
  const v = value.trim();
  return (
    v === "" ||
    v === "#" ||
    v === DEMO_PASSWORD_PLACEHOLDER ||
    /^(todo|tbd|placeholder|coming soon)$/i.test(v) ||
    /example\.(com|org)/i.test(v)
  );
}

export const profile: ProfileData = {
  name: "Devansh Lamba",
  firstName: "Devansh",
  role: "Backend engineer",
  headline: "Backend Systems & Automation",
  location: "Pune, Maharashtra, India",
  hometown: "Chhindwara, Madhya Pradesh",
  site: "https://devanshlamba.in/",
  // The one place every résumé link comes from: the corner button, the
  // assistant's contact answer, the recruiter pitch, the palette and the
  // get_contact tool. Empty hides all of them. This is the one-page résumé
  // from `npm run resume:one-page`; the two-page one (`npm run resume`) is at
  // /resume.pdf. Neither has a phone number.
  resume: "/assets/Devansh_Lamba_Resume.pdf",

  about:
    "I build backend systems that ship, not slideware. I built and run LeadLoop, a multi-tenant SaaS live and in daily use in 10+ restaurants: bookings, WhatsApp ordering, online billing, Razorpay payments, marketing and revenue in one dashboard. Solo, I also shipped Siliqo, a multi-tenant agentic customer-support API with 7,400+ lines of code, 38 endpoints and 68 passing tests, running RAG on PostgreSQL + pgvector behind one provider-agnostic LLM layer across OpenAI, Anthropic and Google, and I'm building Vayris, an open-source (Apache 2.0) local-first AI agent for Windows. I design for real usage: secure multi-tenancy, plain code before LLM calls, and code that's still readable a year later. Outside engineering, I document the process for 1K+ subscribers across platforms.",

  services: [
    {
      id: "ai-automation",
      title: "AI & AUTOMATION",
      subtitle: "Workflow Intelligence for Organizations",
      description:
        "AI specialist helping organizations automate workflows—internal ops and customer-facing—so teams ship faster with less manual work.",
      tags: [
        "LLMs & agents",
        "Workflow design",
        "RAG & retrieval",
        "Evals & guardrails",
        "Integrations",
        "Product strategy",
      ],
    },
    {
      id: "build-scale",
      title: "BUILD & SCALE",
      subtitle: "Shipping AI in Production",
      description:
        "I build the systems behind it: APIs, data, voice/real-time, and full-stack products—production-ready, not slide decks.",
      tags: [
        "Node.js",
        "Python",
        "REST & real-time APIs",
        "PostgreSQL",
        "MongoDB",
        "React",
        "Cloud & infra",
      ],
    },
  ],

  career: [
    {
      id: "leadloop",
      title: "LeadLoop",
      role: "Founder & Lead Developer",
      when: "NOW",
      description:
        "Built solo and run a multi-tenant platform live in 10+ restaurants: bookings, orders, WhatsApp ordering, online billing, payments, marketing and revenue in one dashboard, with Razorpay payments per merchant and per-restaurant WhatsApp automation as a Razorpay and Meta Business Tech Provider.",
      projectId: "leadloop",
    },
    {
      id: "andor-labs",
      title: "And/or Labs",
      role: "Technical Advisor",
      when: "Remote",
      link: "https://andorlabs.ca",
      description:
        "Advised And/or Labs, a growth consultancy in Calgary, Canada, on its software stack and workflow design for GTM engineering work, and designed AI-agent approaches to automate recurring multi-step tasks, using tools such as Paperflow. Letter of recommendation.",
    },
    {
      id: "siliqo",
      title: "Siliqo — Agentic Customer Support API",
      role: "Solo Builder",
      when: "2026",
      description:
        "Built a multi-tenant SaaS backend (7,400+ LOC, 38 endpoints, 68 passing tests) powering an embeddable AI support widget — RAG on PostgreSQL + pgvector, agentic tool-calling, provider-agnostic LLM abstraction across OpenAI, Anthropic, and Google.",
      projectId: "siliqo",
    },
    {
      id: "vayris",
      title: "Vayris",
      role: "Open-Source AI Agent, Independent Builder",
      when: "Ongoing",
      description:
        "Building a local-first, agentic AI assistant for Windows with a tri-path routing architecture (deterministic, fast-LLM, and deep-LLM reasoning) sharing a unified tool registry.",
      projectId: "vayris",
    },
    {
      id: "ordo",
      title: "Ordo",
      role: "Founder & Developer",
      when: "2025",
      description:
        "Founded and designed the architecture and backend (auth, orders, inventory APIs) of a hyperlocal quick-commerce platform linking local retailers, customers and riders. The build is paused.",
      projectId: "ordo",
    },
    {
      id: "problem-solving",
      title: "Problem Solving",
      role: "DSA & Logic",
      when: "Ongoing",
      description:
        "Actively solving algorithmic problems to improve thinking, efficiency, and system-level understanding.",
    },
  ],

  projects: [
    {
      id: "leadloop",
      title: "LeadLoop",
      category: "Outsourced Digital Department for Restaurants",
      stack: ["Next.js", "Docker", "Supabase (PostgreSQL)", "Monorepo", "Multi-tenant", "Razorpay", "Meta WhatsApp API", "Railway", "Cloudflare"],
      image: "/images/leadloop-cover.png",
      alt: "LeadLoop cover: an outsourced digital department for restaurants, run from one dashboard, with bookings, orders, payments, marketing and revenue.",
      link: "https://theleadloop.in",
      links: [{ label: "Website", href: "https://theleadloop.in" }],
      status: "live",
      role: "Founder & lead developer",
      repo: { visibility: "private" },
      summary:
        "An outsourced digital department for restaurants, live and in daily use in 10+ restaurants, run from one dashboard: table bookings, food orders, WhatsApp ordering, online billing, payments, marketing and daily revenue, with Razorpay payments and WhatsApp automation built in.",
      highlights: [
        "Built solo a multi-tenant platform running in production for 10+ restaurants: bookings, orders, payments, marketing and revenue in one dashboard; it deliberately leaves out inventory and staff management.",
        "Razorpay Tech Provider: restaurants are onboarded to Razorpay services from inside the platform, with payments handled per merchant.",
        "Meta Business Tech Provider: customers order over WhatsApp, and each restaurant gets WhatsApp automation for bookings, order updates and marketing messages.",
        "Online billing for restaurants, built into the same dashboard.",
        "Protects sensitive data with AES-256 and runs on managed cloud infrastructure (Railway, Cloudflare), so new restaurants onboard without re-architecting.",
        "Multi-tenant by design: every restaurant runs on one shared template, and features unlock according to its subscription tier (plan-based feature locking).",
        "Monorepo with a Next.js dashboard and a separate Dockerised core service, on Supabase (PostgreSQL).",
        "Cost-aware: whatever plain code can do is done by code, and the cheapest suitable LLM is used only where it is needed, which keeps running costs low.",
      ],
      planned: ["Voice and AI-call ordering in higher tiers"],
    },
    {
      id: "siliqo",
      title: "Siliqo",
      category: "Agentic Customer Support API Platform",
      stack: ["Python", "PostgreSQL + pgvector", "RAG", "Multi-tenant SaaS"],
      image: "/images/siliqo-cover.webp",
      alt: "Siliqo cover — “Agentic AI customer support, as an API”, with RAG on pgvector, tool-calling and human handoff, and figures for lines of backend, API endpoints and passing tests.",
      link: "https://siliqo-beta.vercel.app/",
      links: [{ label: "Live site", href: "https://siliqo-beta.vercel.app/" }],
      repo: { visibility: "private" },
      status: "live",
      period: "Sep 2026 - Present",
      role: "Solo builder",
      highlights: [
        "Architected a multi-tenant backend (7,400+ LOC, 38 endpoints, 68 passing tests) powering an embeddable AI support widget with RAG, agentic tool-calling, and automatic human escalation.",
        "Built a provider-agnostic LLM abstraction layer unifying OpenAI, Anthropic, and Google behind a single streaming interface, so switching providers is a configuration change.",
        "Designed a two-key API authentication model (domain-locked public key plus secret key) modeled on Stripe and Razorpay, with AES-256-GCM credential encryption using versioned, tenant-bound keys.",
        "Built the RAG pipeline on PostgreSQL + pgvector with HNSW indexing, and agentic tool-calling through HMAC-signed webhooks with SSRF protection and a bounded execution loop.",
        "Shipped a zero-build JavaScript widget, verified with automated browser testing, streaming responses over REST and Server-Sent Events (SSE).",
      ],
    },
    {
      id: "vayris",
      title: "Vayris",
      category: "Open-Source AI Agent for Windows",
      stack: ["Electron", "React", "TypeScript", "Agentic Routing", "MCP"],
      image: "/images/vayris-cover.webp",
      alt: "Vayris cover — “An agent that never leaves your machine”, an open-source local-first desktop agent, with Zero-LLM, Fast LLM and Deep agentic LLM routing paths.",
      link: "https://vayris-website.vercel.app/",
      links: [
        { label: "GitHub", href: "https://github.com/DevanshLamba/vayris-ai" },
        { label: "Website", href: "https://vayris-website.vercel.app/" },
      ],
      repo: { visibility: "public", license: "Apache 2.0" },
      status: "live",
      period: "Aug 2026 - Present",
      role: "Independent builder",
      highlights: [
        "Built a locally run, open-source (Apache 2.0) multi-agent personal assistant that executes system-level operations through specialized planning and execution agents, written in Python with LLM APIs.",
        "Designed a tri-path routing architecture (a deterministic OS-command path, a lightweight conversational LLM, and deep agentic multi-step reasoning) sharing one unified tool registry, with MCP integration for extending capabilities.",
        "Integrated retrieval-augmented generation (RAG) to ground responses in local context, with guardrails that stop the agent taking unsafe or irreversible actions.",
        "Runs on either a user-supplied LLM API key or a fully local model, and ships as a monorepo with an Electron desktop client and a React web client.",
        "Phase 2 is complete and in testing, and it is being packaged as a native Windows app.",
      ],
    },
    {
      id: "ordo",
      title: "Ordo",
      category: "Hyperlocal Quick-Commerce Platform",
      stack: ["Node.js", "React Native", "MongoDB", "REST APIs"],
      image: "/images/ordo-cover.webp",
      alt: "Ordo cover — “Groceries in five minutes”, hyperlocal quick-commerce for retailers, customers and riders, launching in Pune.",
      link: "https://ordo-website-two.vercel.app/",
      links: [{ label: "Landing site", href: "https://ordo-website-two.vercel.app/" }],
      deployed: false,
      status: "in-development",
      period: "Jan 2025 - Present",
      role: "Founder & developer",
      highlights: [
        "Founded Ordo, a hyperlocal quick-commerce startup connecting local retailers, customers, and delivery partners in Pune, and designed its architecture and backend. The build is currently paused.",
        "Designed secure REST APIs for authentication, order management, and inventory operations, validated with Postman.",
        "Designed backend workflows for order processing and delivery tracking, and a React Native app with real-time order status updates.",
      ],
    },
    {
      id: "cloudtasks",
      title: "CloudTasks",
      category: "Learning Project — Task Tracker on an Azure Linux VM",
      stack: [
        "FastAPI",
        "SQLite",
        "Docker",
        "Caddy",
        "Azure",
        "OpenTofu",
        "Cloudflare DNS",
      ],
      image: "/images/cloudtasks-tasks.webp",
      link: "https://tasks.devanshlamba.in",
      alt: "CloudTasks task board in dark mode, signed in as the read-only demo account, showing colour-coded task cards and a Tasks / VM status switcher.",
      status: "learning",
      summary:
        "A college PBL experiment: a task tracker with a pastel UI and a live VM status panel, running 24/7 on a small Arm Linux VM in Azure and covered by 41 automated tests.",
      learned: [
        "Provisioning a small Arm Linux VM on Azure with OpenTofu and CLI scripts — NSG rules, a static public IP, and keeping it inside student credit",
        "Packaging the app with Docker and keeping it on an internal network behind Caddy",
        "Automatic HTTPS from Let's Encrypt, with a custom domain pointed through Cloudflare DNS",
        "Authentication basics — argon2id hashes, server-side sessions, CSRF tokens, rate limiting, and a read-only demo account",
      ],
      limits:
        "A learning build, not production: one small VM, SQLite, no autoscaling and no high availability.",
      // Read-only demo login, shown on the card on purpose. The account is
      // read-only and the password is public; set it back to
      // DEMO_PASSWORD_PLACEHOLDER to hide the credentials line again.
      demo: { username: "demo", password: "123456789012" },
      links: [
        { label: "Live demo (login required)", href: "https://tasks.devanshlamba.in" },
        { label: "GitHub", href: "https://github.com/devanshlamba/azure-vm-deploy" },
      ],
    },
  ],

  skills: [
    {
      id: "languages",
      label: "Languages",
      core: true,
      items: ["Java", "JavaScript", "TypeScript", "Python", "SQL"],
    },
    {
      id: "backend",
      label: "Backend & APIs",
      core: true,
      items: [
        "Spring Boot",
        "Node.js",
        "Express.js",
        "REST API Design",
        "Server-Sent Events (SSE)",
      ],
    },
    {
      id: "payments",
      label: "Payments & Messaging",
      core: true,
      items: [
        "Razorpay (merchant onboarding, payments, webhooks)",
        "WhatsApp Business / Meta Cloud API",
      ],
    },
    {
      id: "ai",
      label: "AI / ML",
      core: true,
      items: [
        "LLM APIs (OpenAI, Anthropic, Google)",
        "Retrieval-Augmented Generation (RAG)",
        "Multi-Agent Systems",
        "Workflow Automation",
        "Prompt Engineering",
      ],
    },
    {
      id: "data-frontend",
      label: "Databases & Frontend",
      core: false,
      items: [
        "PostgreSQL",
        "pgvector",
        "MongoDB",
        "MySQL",
        "Next.js",
        "React.js",
        "React Native",
        "HTML",
        "CSS",
      ],
    },
    {
      id: "security-infra",
      label: "Security, Infra & Tools",
      core: false,
      items: [
        "AES-256 Encryption",
        "JWT Auth",
        "HMAC-Signed Webhooks",
        "Docker",
        "Railway",
        "Cloudflare",
        "Git",
        "GitHub",
        "Postman",
        "Linux",
        "Render",
        "Vercel",
        "Supabase",
        "Meta Business Suite",
        "Google Ads",
      ],
    },
  ],

  education: [
    {
      id: "bvcoe",
      institution: "Bharati Vidyapeeth College of Engineering",
      location: "Pune, Maharashtra",
      degree: "Bachelor of Technology in Computer Engineering",
      period: "Aug 2023 - Present",
      detail: "CGPA: 8.39/10",
    },
  ],

  certifications: [
    { id: "oracle-agentic-ai", name: "Agentic AI Fundamentals", issuer: "Oracle" },
    { id: "apna-dsa", name: "Data Structures & Algorithms", issuer: "Apna College" },
    {
      id: "fullstack-web",
      name: "Full Stack Web Development",
      issuer: "Apna College; Chai aur Code / Udemy",
    },
  ],

  achievements: [
    {
      id: "leetcode",
      title: "200+ LeetCode problems",
      detail: "Solved 200+ problems focused on data structures and algorithms.",
    },
    {
      id: "open-source",
      title: "Open-source release",
      detail:
        "Created and released Vayris, a local multi-agent personal assistant, under the Apache 2.0 license.",
    },
    {
      id: "founder",
      title: "Founder of LeadLoop and Ordo",
      detail:
        "Founded and runs LeadLoop, live in 10+ restaurants, and founded Ordo, a hyperlocal quick-commerce startup connecting local retailers, customers, and delivery partners (build paused).",
    },
  ],

  // Add notes here to teach the assistant things the page doesn't say, e.g.
  // { id: "looking-for", title: "What he's looking for", text: "…", tags: ["hiring", "role", "internship"] }
  notes: [
    {
      id: "looking-for",
      title: "What he's looking for",
      text: "He is looking for full-time SDE and backend roles, across backend, AI, payments and automation engineering.",
      tags: ["hiring", "hire", "role", "roles", "job", "full-time", "sde", "internship", "intern", "opportunity", "open", "looking", "position"],
    },
    {
      id: "location",
      title: "Where he can work",
      text: "He is based in Pune and his home town is Chhindwara, Madhya Pradesh. He is open to roles in Pune, in Bangalore or remote, depending on the offer.",
      tags: ["location", "based", "relocate", "relocation", "remote", "onsite", "bangalore", "bengaluru", "pune", "hometown", "from", "city"],
    },
  ],

  contact: {
    // Rendered in the Contact section only. `private` keeps it out of the
    // assistant's index so it can't be scraped from a chat answer.
    email: { display: "devansh@devanshlamba.in", href: "mailto:devansh@devanshlamba.in", private: true },
    connect: {
      label: "LinkedIn — devanshlamba",
      href: "https://www.linkedin.com/in/devanshlamba/",
    },
    focus: [
      "Backend Systems, Automation & System Design",
      "Building real-world workflows and scalable systems",
    ],
    socials: [
      { id: "github", label: "GitHub", handle: "devanshlamba", href: "https://github.com/devanshlamba" },
      { id: "linkedin", label: "LinkedIn", handle: "devanshlamba", href: "https://www.linkedin.com/in/devanshlamba/" },
      { id: "x", label: "Twitter", handle: "devanshlamba", href: "https://x.com/devanshlamba" },
      { id: "youtube", label: "YouTube", handle: "@devanshlamba", href: "https://www.youtube.com/@devanshlamba" },
      { id: "instagram", label: "Instagram", handle: "dvnshlamba", href: "https://www.instagram.com/dvnshlamba/" },
    ],
  },

  // What the assistant's pitch and tour skills draw on. They pick facts from
  // the sections above; nothing here is new content.
  assistant: {
    pitches: {
      recruiter: {
        label: "Recruiter",
        projectIds: ["leadloop", "siliqo", "vayris"],
        skillGroupIds: ["languages", "backend", "payments", "ai"],
        actions: ["respond", "resume", "linkedin", "match"],
      },
      engineer: {
        label: "Engineer",
        projectIds: ["siliqo", "vayris"],
        skillGroupIds: ["backend", "ai"],
        actions: ["respond", "github", "work", "project:vayris"],
      },
      founder: {
        label: "Founder",
        projectIds: ["leadloop", "ordo", "siliqo"],
        skillGroupIds: [],
        actions: ["respond", "linkedin", "project:leadloop"],
      },
      browsing: {
        label: "Just browsing",
        projectIds: ["leadloop", "siliqo", "vayris", "ordo", "cloudtasks"],
        skillGroupIds: [],
        actions: ["tour", "work", "respond"],
      },
    },
    tour: [
      { id: "intro", targetId: "landingDiv", title: "Hello", kind: "intro" },
      { id: "about", targetId: "about", title: "About", kind: "about" },
      { id: "services", targetId: "whatido", title: "What I do", kind: "services" },
      { id: "career", targetId: "career", title: "Journey", kind: "career" },
      { id: "work", targetId: "work", title: "Work", kind: "work" },
      { id: "contact", targetId: "contact", title: "Contact", kind: "contact" },
      { id: "respond", targetId: "respond", title: "Leave a response", kind: "respond" },
    ],
  },
};

export default profile;
