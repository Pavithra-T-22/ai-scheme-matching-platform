import {
  BadgeCheck,
  Bot,
  Calculator,
  ClipboardCheck,
  FileStack,
  FileText,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  ListChecks,
  Search,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react';

export const BENEFICIARY_NAV = [
  { label: 'Overview', to: '/beneficiary', icon: LayoutDashboard, end: true },
  { label: 'My profile', to: '/beneficiary/profile', icon: UserRound },
  {
    label: 'Recommended schemes',
    to: '/beneficiary/recommended',
    icon: Sparkles,
  },
  { label: 'Find government schemes', to: '/beneficiary/schemes', icon: Search },
  {
    label: 'Eligibility checker',
    to: '/beneficiary/eligibility',
    icon: ClipboardCheck,
  },
  {
    label: 'Get scheme assistance',
    to: '/beneficiary/assistance',
    icon: Handshake,
  },
  {
    label: 'Repayment calculator',
    to: '/beneficiary/repayment',
    icon: Calculator,
  },
  { label: 'Channel partners', to: '/beneficiary/partners', icon: UsersRound },
  { label: 'AI Scheme Assistant', to: '/beneficiary/ai-assistant', icon: Bot },
];

export const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Government schemes', to: '/admin/schemes', icon: FolderKanban },
  { label: 'Eligibility rules', to: '/admin/eligibility-rules', icon: ListChecks },
  { label: 'Channel partners', to: '/admin/partners', icon: Handshake },
  { label: 'Applications', to: '/admin/applications', icon: FileText },
  { label: 'Scheme documents', to: '/admin/documents', icon: FileStack },
  { label: 'Verified sources', to: '/admin/sources', icon: BadgeCheck },
];

export const ADMIN_DEMO_USER = {
  name: 'Arjun Rao',
  initials: 'AR',
  role: 'Administrator · demo',
};
