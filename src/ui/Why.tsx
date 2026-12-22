import type { ReactNode } from 'react';
import type { Rule } from '../rules/types.ts';

const STATUS: Record<Rule['status'], string> = { unverified: 'Unverified', sourced: 'Sourced', reviewed: 'Reviewed' };

export function Why({ about, children }: { about: string; children: ReactNode }) {
  return <details className="why"><summary>Why<span className="visually-hidden">: {about}</span></summary><div>{children}</div></details>;
}

export function RuleStatus({ rule }: { rule?: Pick<Rule, 'status' | 'reviewedBy'> }) {
  const status = rule?.status ?? 'unverified';
  return <span className="status">{STATUS[status]}{status === 'reviewed' && rule?.reviewedBy ? ` by ${rule.reviewedBy}` : ''}</span>;
}
