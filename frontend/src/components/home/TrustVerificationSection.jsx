import {
  DatabaseZap,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import SectionHeading from '../common/SectionHeading.jsx';

const pillars = [
  {
    icon: FileCheck2,
    title: 'Source-first scheme records',
    text: 'A scheme is published only after it has an official source title, a source link and a verification date. Until then, figures show “Information not verified yet.”',
  },
  {
    icon: ShieldCheck,
    title: 'No invented financial figures',
    text: 'Loan amounts, interest rates, repayment periods and eligibility rules are never filled with guesses or sample government figures.',
  },
  {
    icon: Sparkles,
    title: 'Honest AI answers',
    text: 'The planned assistant will answer only from retrieved verified documents, show its sources, and say when the documents do not contain an answer.',
  },
  {
    icon: LockKeyhole,
    title: 'Privacy and secure admin access',
    text: 'Preview forms do not collect Aadhaar numbers, bank credentials or real documents. Administrator access will be controlled by the backend, not by public sign-up.',
  },
];

export default function TrustVerificationSection() {
  return (
    <section
      id="trust-verification"
      className="trust-section"
      aria-labelledby="trust-verification-title"
    >
      <div className="container">
        <SectionHeading
          id="trust-verification-title"
          eyebrow="Trust and verification"
          title="Clear about what is verified."
          description="Trust matters when a decision affects your business or education. StartupGrowth shows what is checked, what is still pending and where each detail comes from."
        />

        <div className="trust-grid">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;

            return (
              <article className="trust-card" key={pillar.title}>
                <span className="trust-card__icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.9} />
                </span>
                <h3>{pillar.title}</h3>
                <p>{pillar.text}</p>
              </article>
            );
          })}
        </div>

        <div className="trust-status">
          <DatabaseZap size={20} aria-hidden="true" />
          <p>
            <strong>Current status:</strong> scheme and partner listings come
            from Supabase and stay labelled sample until verified. The AI Scheme
            Assistant answers only from uploaded official scheme PDFs. Admin
            pages and application tracking remain local previews.
          </p>
        </div>
      </div>
    </section>
  );
}
