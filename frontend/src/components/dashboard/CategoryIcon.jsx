import { GraduationCap, Landmark, Wallet } from 'lucide-react';

const CATEGORY_META = {
  'Micro Finance': { icon: Wallet, tone: 'teal' },
  'Term Loan': { icon: Landmark, tone: 'navy' },
  'Education Loan': { icon: GraduationCap, tone: 'sky' },
};

export default function CategoryIcon({ category, size = 20 }) {
  const meta = CATEGORY_META[category] ?? { icon: Wallet, tone: 'teal' };
  const Icon = meta.icon;

  return (
    <span
      className={`dash-category-icon dash-category-icon--${meta.tone}`}
      aria-hidden="true"
    >
      <Icon size={size} />
    </span>
  );
}
