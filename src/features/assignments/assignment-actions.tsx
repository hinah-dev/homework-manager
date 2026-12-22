import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { deleteAssignment, setClosed } from "./actions";
import type { AssignmentRow } from "./queries";

/** 宿題を直す、取り扱いを終える、消すボタン */
export function AssignmentActions({
  assignment: a,
  small = false,
}: {
  assignment: AssignmentRow;
  small?: boolean;
}) {
  const names = a.students.map((s) => `${s.name}さん`).join("、");
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* PDFには氏名を1人分だけ入れるので、2人以上に出した古い宿題は直せない */}
      {a.students.length === 1 && (
        <Link
          className={`btn ${small ? "btn-small" : ""}`}
          href={`/assignments/${a.id}/edit`}
          aria-label={small ? `${names}の「${a.title}」を編集` : undefined}
        >
          編集
        </Link>
      )}
      <ActionButton
        small={small}
        label={a.closed ? "取り扱い中に戻す" : "取り扱い終了にする"}
        ariaLabel={
          small
            ? `${names}の「${a.title}」を${a.closed ? "取り扱い中に戻す" : "取り扱い終了にする"}`
            : undefined
        }
        action={setClosed.bind(null, a.id, !a.closed)}
      />
      <ActionButton
        small={small}
        icon="trash"
        label="削除"
        ariaLabel={small ? `${names}の「${a.title}」を削除` : undefined}
        confirmMessage={`${names}に出した「${a.title}」を削除します。PDFと理解度の記録も消えます。元には戻せません。\n問題は残ります。\n\n削除しますか？`}
        action={deleteAssignment.bind(null, a.id)}
      />
    </div>
  );
}
