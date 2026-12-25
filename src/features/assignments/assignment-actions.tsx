import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { purgeAssignments, setClosed, setTrashed } from "./actions";
import type { AssignmentRow } from "./queries";

/** 宿題を直す、解説済みにする、ゴミ箱へ移すボタン。ゴミ箱の中では、戻すか完全に消す */
export function AssignmentActions({
  assignment: a,
  small = false,
}: {
  assignment: AssignmentRow;
  small?: boolean;
}) {
  const target = `${a.students.map((s) => `${s.name}さん`).join("、")}の「${a.title}」`;
  const aria = (label: string) => (small ? `${target}を${label}` : undefined);
  if (a.trashed) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          small={small}
          icon="undo"
          label="元に戻す"
          ariaLabel={aria("元に戻す")}
          action={setTrashed.bind(null, a.id, false)}
        />
        {/* 詳しい画面で消すと、開いている画面そのものがなくなるので、一覧だけに置く */}
        {small && (
          <ActionButton
            small
            danger
            icon="trash"
            label="完全に削除"
            ariaLabel={aria("完全に削除")}
            confirmMessage={`${target}を完全に削除します。PDF、理解度、学習状況の記録も消えます。元には戻せません。\n問題は残ります。\n\n削除しますか？`}
            action={purgeAssignments.bind(null, [a.id])}
          />
        )}
      </div>
    );
  }
  const close = a.closed ? "解説前に戻す" : "解説済みにする";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* PDFには氏名を1人分だけ入れるので、2人以上に出した古い宿題は直せない */}
      {a.students.length === 1 && (
        <Link
          className={`btn ${small ? "btn-small" : ""}`}
          href={`/assignments/${a.id}/edit`}
          aria-label={aria("編集")}
        >
          編集
        </Link>
      )}
      <ActionButton
        small={small}
        label={close}
        ariaLabel={aria(close)}
        action={setClosed.bind(null, a.id, !a.closed)}
      />
      <ActionButton
        small={small}
        danger
        icon="trash"
        label="削除"
        title="ゴミ箱に移します。後から元に戻せます。"
        ariaLabel={aria("削除")}
        action={setTrashed.bind(null, a.id, true)}
      />
    </div>
  );
}
