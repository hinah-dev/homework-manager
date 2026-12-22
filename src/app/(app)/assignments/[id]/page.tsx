import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PdfDownloads } from "@/features/assignments/pdf-downloads";
import { getAssignment } from "@/features/assignments/queries";
import { formatDate, formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "課題" };

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const assignment = await getAssignment(await createClient(), id);
  if (!assignment) notFound();
  return (
    <div className="max-w-2xl space-y-8">
      <div className="space-y-2">
        <h1 className="title">{assignment.title}</h1>
        <p>
          作成日 {formatDate(assignment.createdAt)}
          {assignment.dueOn && `　提出期限 ${formatDay(assignment.dueOn)}`}
        </p>
      </div>
      <section className="space-y-3">
        <h2 className="font-bold">PDFのダウンロード</h2>
        {assignment.students.map((s) => (
          <div key={s.id} className="space-y-1">
            {assignment.students.length > 1 && <p>{s.name}</p>}
            <PdfDownloads assignmentId={id} studentName={s.name} issuedAt={assignment.createdAt} />
          </div>
        ))}
        <p className="text-xs">後から問題を直しても、このPDFは作ったときの内容のままです。</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold">生徒</h2>
        <ul>
          {assignment.students.map((s) => (
            <li key={s.id}>
              <Link className="link" href={`/students/${s.id}`}>
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold">問題</h2>
        <ol>
          {assignment.problems.map((p, i) => (
            <li key={p.id}>
              第{i + 1}問　
              <Link className="link" href={`/problems/${p.id}`}>
                {p.title}
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <Link className="btn" href={`/assignments/new?from=${id}`}>
        複製して新しい課題を作る
      </Link>
    </div>
  );
}
