import type { ReactNode } from "react";
import { ProblemDetails, ProblemPlace } from "./problem-badges";
import { ProblemPreview } from "./problem-preview";
import type { ProblemRow } from "./queries";

/** 問題のカードの上の段。左の約2割に分野とタグ、右の約8割に問題文を置く */
export function ProblemCardBody({
  problem: p,
  opened,
  onToggle,
  lead,
  children,
}: {
  problem: ProblemRow;
  opened: boolean;
  onToggle: () => void;
  /** 分野の上に置くもの */
  lead?: ReactNode;
  /** タグの下に置くもの */
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-x-6 gap-y-3 md:grid-cols-[minmax(12rem,1fr)_4fr]">
      <div className="min-w-0 space-y-3">
        {lead}
        <ProblemPlace problem={p} />
        <ProblemDetails problem={p} />
        {children}
      </div>
      <div className="min-w-0 border-line md:border-l md:pl-6">
        <ProblemPreview title={p.title} body={p.body} opened={opened} onToggle={onToggle} />
      </div>
    </div>
  );
}
