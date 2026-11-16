"use client";

import { faArrowLeft, faUserPen } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import type { Contest } from "@/types/exam";
import extractExample from "@/utils/extractExample";

import DesktopOnly from "@/components/DesktopOnly";
import ExamEditor, {
  type ExamEditorInitial,
  type ExamEditorValues,
} from "@/components/exam-editor/ExamEditor";

/**
 * Sửa đề BẤT KỲ trong trang quản trị (administrator / manager): dùng lại trình soạn đề,
 * nhưng đọc / ghi qua API /admin/examples/* (API thường chỉ cho chủ đề sửa).
 */
export default function AdminEditExam() {
  const { slug } = useParams<{ slug: string }>();
  const [initial, setInitial] = useState<ExamEditorInitial>();
  const [author, setAuthor] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    request
      .get<Contest>(`admin/examples/${slug}`)
      .then(({ data: contest }) => {
        const info = extractExample(contest);
        setAuthor(contest.user?.name);
        setInitial({
          name: info.name,
          credits: String(info.credits ?? ""),
          sector: info.sector,
          image: info.image || "",
          parts: contest.question,
        });
      })
      .catch(() => setError(true));
  }, [slug]);

  const handleSave = async (values: ExamEditorValues) => {
    await request.put(`admin/examples/${slug}`, {
      name: values.name,
      sector: values.sector,
      credits: values.credits,
      question: values.parts,
      image: values.image || null,
    });
  };

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-lg font-semibold">Không tải được đề thi</p>
        <p className="text-sm text-text/60">
          Đề có thể đã bị xóa hoặc bạn không còn quyền quản lý.
        </p>
        <Link
          href={ROUTES.adminExams}
          className="mt-2 text-sm font-semibold text-primary hover:underline"
        >
          Về danh sách đề
        </Link>
      </div>
    );
  }

  if (!initial) {
    return (
      <div className="flex w-full items-center justify-center py-16">
        <Loading />
      </div>
    );
  }

  return (
    <DesktopOnly>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-solid border-amber-500/40 bg-amber-500/10 px-4 py-2.5">
        <span className="flex items-center gap-2 text-sm">
          <FontAwesomeIcon
            icon={faUserPen}
            className="text-sm text-amber-500"
          />
          <span className="text-sm">
            Bạn đang sửa đề của{" "}
            <b className="text-sm">{author ?? "người khác"}</b> với quyền quản
            trị.
          </span>
        </span>
        <Link
          href={ROUTES.adminExams}
          className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
          <span className="text-sm">Danh sách đề</span>
        </Link>
      </div>
      <ExamEditor
        key={slug}
        initial={initial}
        onSave={handleSave}
        backHref={ROUTES.adminExams}
      />
    </DesktopOnly>
  );
}
