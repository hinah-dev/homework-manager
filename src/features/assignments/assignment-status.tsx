import { Icon } from "@/components/icon";

/** 解説がまだの宿題は黄色、済んだ宿題は緑で見分ける */
export const statusCard = (closed: boolean) =>
  closed ? "border-green-600 bg-green-50" : "border-amber-400 bg-white";

export function AssignmentStatus({ closed }: { closed: boolean }) {
  return closed ? (
    <span className="badge inline-flex items-center gap-1 bg-green-700 font-bold text-white">
      <Icon name="check" />
      解説済み
    </span>
  ) : (
    <span className="badge badge-warn font-bold">解説前</span>
  );
}
