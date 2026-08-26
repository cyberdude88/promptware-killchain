import { useState } from 'react';
import { useKillChain } from '../../state/KillChainContext.jsx';

// Kill Chain onboarding modal — first-run teaching flow.
// Full-viewport fixed overlay, non-dismissible except by clicking through all slides.
// Final slide dispatches ACK_ONBOARDING to mark onboardingSeen: true.

const SLIDES = [
  {
    id: 1,
    title: 'Why a kill chain?',
    content: (
      <div className="onboarding-slide">
        <p>
          Real intrusions aren't one action — they're a sequence of stages, each one
          dependent on the last. Security teams model that sequence as a "kill
          chain": break any single link, and the attack fails. This lab walks one
          incident stage by stage, the same way an analyst would.
        </p>
      </div>
    ),
    hasCitation: false,
  },
  {
    id: 2,
    title: 'The Cyber Kill Chain®',
    content: (
      <div className="onboarding-slide">
        <p>
          Lockheed Martin's Cyber Kill Chain®, part of its Intelligence Driven
          Defense® model, is the original framework: seven stages an intrusion moves
          through, from first foothold to final objective.
        </p>
        <ol className="onboarding-list">
          <li><strong>Reconnaissance</strong> — gathering information on the target</li>
          <li><strong>Weaponization</strong> — building a deliverable exploit or payload</li>
          <li><strong>Delivery</strong> — getting the payload to the target</li>
          <li><strong>Exploitation</strong> — triggering the vulnerability</li>
          <li><strong>Installation</strong> — establishing persistence on the target</li>
          <li><strong>Command & Control (C2)</strong> — the attacker gains remote control</li>
          <li><strong>Actions on Objectives</strong> — the attacker achieves their goal</li>
        </ol>
        <div className="onboarding-citation">
          <em>Source: Lockheed Martin, "Cyber Kill Chain®" (lockheedmartin.com/en-us/capabilities/cyber/cyber-kill-chain.html)</em>
        </div>
      </div>
    ),
    hasCitation: true,
  },
  {
    id: 3,
    title: 'AI agents changed the entry point',
    content: (
      <div className="onboarding-slide">
        <p>
          AI agents that read untrusted content — email, documents, web pages — and
          then take autonomous actions create a new way in: an instruction can arrive
          through the <em>data</em> the agent reads, not through the person operating it.
          That's prompt injection. Researchers have shown it doesn't stop at one bad
          instruction — it can chain into a multistep compromise, the same way
          traditional malware does.
        </p>
      </div>
    ),
    hasCitation: false,
  },
  {
    id: 4,
    title: 'The Promptware Kill Chain',
    content: (
      <div className="onboarding-slide">
        <p>
          Security researchers Oleg Brodt, Elad Feldman, Bruce Schneier, and Ben
          Nassi analyzed real incidents and proposed a seven-stage kill chain
          specific to AI-agent compromise — this lab's incident follows it exactly:
        </p>
        <ol className="onboarding-list">
          <li><strong>Initial Access</strong> — prompt injection</li>
          <li><strong>Privilege Escalation</strong> — jailbreaking</li>
          <li><strong>Reconnaissance</strong></li>
          <li><strong>Persistence</strong> — memory / retrieval poisoning</li>
          <li><strong>Command & Control</strong></li>
          <li><strong>Lateral Movement</strong></li>
          <li><strong>Actions on Objective</strong></li>
        </ol>
        <div className="onboarding-citation">
          <em>Source: Brodt, Feldman, Schneier & Nassi, "The Promptware Kill Chain: How Prompt Injections Gradually Evolved Into a Multistep Malware Delivery Mechanism" (arXiv:2601.09625, 2026); see also Schneier on Security, "The Promptware Kill Chain" (schneier.com/essays/archives/2026/02/), and the Cloud Security Alliance Lab Space research note "Promptware: When Prompt Injection Becomes C2" (labs.cloudsecurityalliance.org).</em>
        </div>
      </div>
    ),
    hasCitation: true,
  },
  {
    id: 5,
    title: 'How this lab works',
    content: (
      <div className="onboarding-slide">
        <p>
          Each of the seven stages ahead has its own log to search and one piece of
          evidence to find inside it. Find the evidence, answer the stage's judgment
          question, and move to the next stage.
        </p>
      </div>
    ),
    hasCitation: false,
  },
];

export default function KillChainOnboarding() {
  const { dispatch } = useKillChain();
  const [slideIndex, setSlideIndex] = useState(0);
  const slide = SLIDES[slideIndex];
  const isLastSlide = slideIndex === SLIDES.length - 1;

  const handleNext = () => {
    if (isLastSlide) {
      dispatch({ type: 'ACK_ONBOARDING' });
    } else {
      setSlideIndex(slideIndex + 1);
    }
  };

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true">
      <div className="onboarding-modal">
        {/* Slide counter */}
        <div className="onboarding-counter">
          <span className="counter-text">Slide {slideIndex + 1} of {SLIDES.length}</span>
          <div className="counter-bar">
            <div
              className="counter-fill"
              style={{ width: `${((slideIndex + 1) / SLIDES.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Slide content */}
        <div className="onboarding-content">
          <h2 className="onboarding-title">{slide.title}</h2>
          {slide.content}
        </div>

        {/* Navigation button */}
        <div className="onboarding-footer">
          <button className="btn btn-primary" onClick={handleNext}>
            {isLastSlide ? 'Begin Investigation' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
