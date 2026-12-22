import type { ReactNode } from 'react';
import { ruleStatus } from '../report/reading.ts';
import type { Rule } from '../rules/types.ts';


export function Why({ about, children }: { about: string; children: ReactNode }) {
  return <details className="why"><summary>Why<span className="visually-hidden">: {about}</span></summary><div>{children}</div></details>;
}

export function RuleStatus({ rule }: { rule: Pick<Rule, 'status' | 'source' | 'reviewedBy'> }) {
  return <span className="status">{ruleStatus(rule)}</span>;
}
