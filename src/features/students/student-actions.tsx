import { ActionButton } from "@/components/action-button";
import { purgeStudents, setActive, setStudentTrashed } from "./actions";

/** 生徒の担当を終える、ゴミ箱へ移すボタン。ゴミ箱の中では、戻すか完全に消す */
export function StudentActions({
  student: s,
  small = false,
}: {
  student: { id: string; name: string; active: boolean; trashed: boolean };
  small?: boolean;
}) {
  const aria = (label: string) => (small ? `${s.name}さんを${label}` : undefined);
  if (s.trashed) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          small={small}
          icon="undo"
          label="元に戻す"
          ariaLabel={aria("元に戻す")}
          action={setStudentTrashed.bind(null, s.id, false)}
        />
        {small && (
          <ActionButton
            small
            danger
            icon="trash"
            label="完全に削除"
            ariaLabel={aria("完全に削除")}
            confirmMessage={`${s.name}さんを完全に削除します。出した宿題、PDF、理解度の記録も消えます。元には戻せません。\n\n削除しますか？`}
            action={purgeStudents.bind(null, [s.id])}
          />
        )}
      </div>
    );
  }
  const active = s.active ? "担当終了にする" : "担当中に戻す";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton
        small={small}
        label={active}
        ariaLabel={aria(active)}
        action={setActive.bind(null, s.id, !s.active)}
      />
      <ActionButton
        small={small}
        danger
        icon="trash"
        label="削除"
        title="ゴミ箱に移します。後から元に戻せます。"
        ariaLabel={aria("削除")}
        action={setStudentTrashed.bind(null, s.id, true)}
      />
    </div>
  );
}
