import type { Metadata } from "next";
import Link from "next/link";
import { Lanes, Layers } from "@/components/Diagram";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why ClearedStack exists, how the project is run, and the full disclaimer: an independent, free, open-source project with no government affiliation.",
  alternates: { canonical: "/about/" },
};

function Block({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-label`}
      className="grid gap-4 border-t border-line py-12 lg:grid-cols-[14rem_minmax(0,42rem)] lg:gap-16"
    >
      <h2 id={`${id}-label`} className="font-mono text-xs uppercase tracking-[0.14em] text-accent lg:pt-1.5">
        {label}
      </h2>
      <div className="prose-cs [&>*:first-child]:mt-0">{children}</div>
    </section>
  );
}

const rules = [
  {
    title: "No revenue.",
    body: "No ads, sponsorships, affiliate links, paid tiers or donations. The project costs its users nothing and earns nothing.",
  },
  {
    title: "No data collection.",
    body: "No analytics, cookies or accounts. This site makes no third-party requests, and its content security policy tells your browser to block any that slip in. As with any website, the company hosting it can see the IP address a page was requested from.",
  },
  {
    title: "Client-side execution.",
    body: "All tools run entirely in your browser. Your labor rates, proposal drafts, and system configurations never leave your machine. There is no backend to send them to, and tools work offline.",
  },
  {
    title: "Public sources only.",
    body: "Tools are built only from material the government has officially released to the public: regulations, standards and guidance. No classified, controlled or otherwise non-public information goes into them, and a leaked document does not count as public.",
  },
  {
    title: "Show the work.",
    body: "Each tool will cite the regulation or standard behind its results, so you can check the answer instead of trusting it.",
  },
  {
    title: "Air-gapped ready.",
    body: "Every tool is designed to run in disconnected environments. You can clone the repository, bundle it, and run it on isolated or tactical networks with zero external dependencies.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14 lg:pt-20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">About</p>
        <span className="font-mono text-xs text-muted">Revised {site.revised}</span>
      </div>
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-[-0.02em] text-balance sm:text-5xl">
        Good engineers should not need a compliance department to bid.
      </h1>

      <div className="mt-14">
        <Block id="mission" label="Mission">
          <p>
            Selling software or services to the Department of Defense takes more than being good at the work. Before a
            small company can bid, it has to price labor the way FAR Part 31 expects, build indirect rates an auditor
            will accept, answer every instruction in Section L and every criterion in Section M, and show how it
            protects controlled unclassified information under NIST SP 800-171 and CMMC.
          </p>
          <p>
            Large contractors have whole departments for this. A one-person company has evenings. Plenty of capable
            engineers look at the pile, decide it is not worth it and take their skills somewhere else, and the
            government ends up with fewer bidders to choose from.
          </p>
          <p>
            Almost all of that knowledge is public. It sits in regulations, standards and agency guides that anyone
            can read. What costs money is turning it into a worked answer for one company’s situation, and that step
            is mostly arithmetic, lookup tables and checklists. Software is good at those.
          </p>
          <p>
            <strong>The work is done by builders, not corporate overhead.</strong> In defense contracting, corporations
            do not write code, configure shipboard networks, or secure enclaves—individual engineers, technicians, and
            craftsmen do. Yet in the traditional defense model, multi-layered prime contractors act as administrative
            tollbooths on cleared labor, capturing the vast majority of contract value simply by managing compliance
            paperwork. The worker who builds the system sees a fraction of their billing rate, while the taxpayer pays
            for sprawling corporate overhead.
          </p>
          <p>
            <strong>
              ClearedStack turns that step into tools and gives the tools away.
            </strong>{" "}
            The aim is workplace autonomy and fair competition: the person doing the actual work should be able to bid,
            win, and own the value of their labor directly. By giving away the compliance, proposal, and pricing tools
            that previously required a corporate back-office, we level the playing field so solo builders, veteran
            founders, and independent engineering teams can compete on their own terms.
          </p>
        </Block>

        <Block id="how" label="How it is organized">
          <p>
            Each tool is a separate, MIT-licensed repository, so it can be read, forked and hosted on its own. This
            site is the index: the <Link href="/tools/">catalog</Link> lists every tool with the regulation it is
            built from, and the <Link href="/guides/">guides</Link> explain the same work in plain language.
          </p>
          <p>
            Behind the catalog is a design for choosing and building tools in the open: a pipeline of ten small
            programs that finds ideas, screens and scores them, and builds each tool from the public rule. It is
            written down in full under <Link href="/platform/">Platform</Link>, with a label on each specification
            saying whether it describes a design, something built or something running.
          </p>
        </Block>

        <Block id="ideas" label="Where ideas come from">
          <p>
            Ideas come from tools that already exist for government-contracting paperwork, from requests, and from
            doing the work. An idea is screened against five knockout gates, scored on a 100-point rubric, and
            decided by a person. Only the job is taken from an existing tool. Its code, text and design are never
            copied, and where a product inspired the job it is credited.
          </p>
          <p className="font-mono text-xs text-muted">
            Read <Link href="/platform/how-we-decide/">How we decide what to build</Link> and{" "}
            <Link href="/platform/clean-room-and-credit/">Clean room and credit</Link>.
          </p>
        </Block>

        <Block id="how-work-is-done" label="How the work is done">
          <p>
            All work on ClearedStack is drafted at authoring time with AI assistance (Claude Code and Antigravity)
            under one human owner who sets direction, decides every outcome, reviews every change, merges, and is
            accountable.
          </p>
          <p>
            Every regulatory statement and mathematical formula is checked by a person against the cited public source
            before it ships. AI output is never the source of a rule, and we never enter CUI, non-public material, real
            contract figures, or personal data into an AI tool.
          </p>
          <p>
            Most importantly: <strong>no AI runs in any tool</strong>, and none is designed into the pipeline that
            builds them. A tool is ordinary code that gives the same answer for the same input every time.
          </p>

          <div className="mt-6">
            <Lanes
              caption="Responsibilities across the human owner and AI assistants."
              lanes={["Human owner", "AI agents (Claude Code, Antigravity)"]}
              steps={[
                {
                  lane: 0,
                  label: "Direction and scope",
                  detail: "Selects priorities, defines guardrails, and sets architectural principles.",
                },
                {
                  lane: 1,
                  label: "Drafting",
                  detail: "Drafts code, unit tests, guides, and structured evaluation records.",
                },
                {
                  lane: 0,
                  label: "Regulatory verification",
                  detail: "Line-by-line check of every rule and arithmetic vector against official statutes.",
                },
                {
                  lane: 0,
                  label: "Merge and release",
                  detail: "Reviews pull requests, signs git commits, publishes repositories, and remains accountable.",
                },
              ]}
            />
          </div>

          <div className="mt-8">
            <Layers
              caption="AI builds, never runs: architectural boundaries protecting contractor privacy."
              layers={[
                {
                  tag: "Client runtime",
                  label: "Your browser runs the tool",
                  detail: "All computation executes locally on your machine in client-side TypeScript.",
                },
                {
                  tag: "Air-gap safety",
                  label: "Tool has no AI and no network calls",
                  detail: "No backend, no database, no model inference, and blocked third-party endpoints.",
                },
                {
                  tag: "Development",
                  label: "AI used only while writing code and guides",
                  detail: "Claude Code and Antigravity assist in authoring under strict zero-CUI data rules.",
                },
                {
                  tag: "Accountability",
                  label: "Owner reviews and merges",
                  detail: "Human maintainer audits against primary public sources before shipping.",
                },
              ]}
            />
          </div>

          <p className="mt-6">
            Read the complete disclosure in{" "}
            <Link href="/platform/built-with-ai/">How AI is used to build this project</Link>.
          </p>
        </Block>

        <Block id="roadmap" label="Roadmap">
          <p>
            The project follows three progressive phases:
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-3">
            <div className="border-t-2 border-ink pt-3 text-sm leading-relaxed">
              <strong className="block text-base text-ink">Phase 1: The Arsenal</strong>
              <span className="mt-1 block text-muted">
                Ship the core catalog of single-purpose client-side tools so small contractors and solo developers have the tools they need to bid.
              </span>
            </div>
            <div className="border-t-2 border-ink pt-3 text-sm leading-relaxed">
              <strong className="block text-base text-ink">Phase 2: The Community</strong>
              <span className="mt-1 block text-muted">
                Open the catalog to contributions from cleared engineers, veterans, and small business builders who do this work every day.
              </span>
            </div>
            <div className="border-t-2 border-ink pt-3 text-sm leading-relaxed">
              <strong className="block text-base text-ink">Phase 3: The Alternative</strong>
              <span className="mt-1 block text-muted">
                Grow an ecosystem of independent builders capable of challenging legacy contractor bloat and delivering modern defense software.
              </span>
            </div>
          </div>
        </Block>

        <Block id="rules" label="Ground rules">
          <ul className="grid gap-6 sm:grid-cols-2">
            {rules.map((rule) => (
              <li key={rule.title} className="border-t-2 border-ink pt-3 text-sm leading-relaxed text-muted">
                <strong className="block text-base">{rule.title}</strong>
                <span className="mt-1 block">{rule.body}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block id="disclaimer" label="Disclaimer">
          <p>
            <strong>ClearedStack is an independent personal project</strong>, built on personal time with personal
            equipment. It is not affiliated with, endorsed by, or sponsored by the U.S. Department of Defense, any
            military service or any other government agency. The views expressed here are the maintainers’ own. They
            do not represent the views of the Department of Defense or its components, or an official position of the
            U.S. Government.
          </p>
          <p>
            <strong>The name is only a name.</strong> ClearedStack does not grant, verify or imply a security
            clearance, a facility clearance, an authorization to operate, or a certification such as CMMC or FedRAMP.
          </p>
          <p>
            <strong>The tools are aids for your own work.</strong> They are not legal, accounting, tax or compliance
            advice, and they can be wrong or out of date. Regulations change. Check results against the current text
            of the governing regulation, and talk to a qualified professional before you rely on a number in a bid or
            sign an attestation.
          </p>
          <p>
            <strong>Keep classified information out.</strong> No tool listed here is approved for it.
          </p>
          <p>
            The software is provided under the{" "}
            <a href={`${site.repo}/blob/main/LICENSE`} rel="noopener">
              MIT License
            </a>
            , without warranty of any kind.
          </p>
        </Block>

        <Block id="contact" label="Contact">
          <p>
            Tool requests, corrections and contributions are welcome at{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a> or on{" "}
            <a href={site.github} rel="noopener">
              GitHub
            </a>
            . If a tool gets a regulation wrong, that is the most useful thing you can report.
          </p>
        </Block>
      </div>
    </div>
  );
}
