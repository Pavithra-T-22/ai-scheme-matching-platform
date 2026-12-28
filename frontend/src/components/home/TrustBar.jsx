import { Layers, ShieldCheck, Sparkles } from 'lucide-react';

const highlights = [
  {
    icon: Layers,
    title: '3 scheme categories',
    description: 'Micro Finance, Term Loan, and Education Loan',
  },
  {
    icon: Sparkles,
    title: 'AI scheme matching',
    description: 'Rule-based checks plus RAG answers from uploaded official documents',
  },
  {
    icon: ShieldCheck,
    title: 'Verified information',
    description: 'Financial figures shown only from official sources',
  },
];

export default function TrustBar() {
  return (
    <section className="trust-bar" aria-label="Platform highlights">
      <div className="container trust-bar__grid">
        {highlights.map((item) => {
          const Icon = item.icon;

          return (
            <div className="trust-item" key={item.title}>
              <span className="trust-item__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={1.9} />
              </span>
              <div>
                <p className="trust-item__title">{item.title}</p>
                <p className="trust-item__text">{item.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
