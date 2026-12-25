"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { newProblemUrl } from "./new-draft";

/** 押すたびに白紙から始める。書きかけの問題は一覧に残る */
export function NewProblemButton() {
  const router = useRouter();
  return (
    <Link
      className="btn btn-main"
      href="/problems/new"
      onNavigate={(e) => {
        e.preventDefault();
        router.push(newProblemUrl());
      }}
    >
      <Icon name="plus" />
      新しい問題
    </Link>
  );
}
