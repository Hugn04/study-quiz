"use client";

import { faBan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";

import ExamEditor, {
  type ExamEditorValues,
} from "@/components/exam-editor/ExamEditor";

export default function CreateExample() {
  const { user } = useAuth();

  // Bị quản lý chặn tạo đề (server cũng từ chối POST /examples).
  if (user?.can_create_exams === false) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-20 text-center text-text">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/12 text-xl text-amber-500">
          <FontAwesomeIcon icon={faBan} />
        </span>
        <p className="text-lg font-semibold">Bạn đang bị hạn chế tạo đề thi</p>
        <p className="max-w-[28rem] text-sm text-text/60">
          Tài khoản của bạn tạm thời không được tạo đề mới. Bạn vẫn làm bài và
          sửa các đề đã có bình thường. Liên hệ quản lý nếu cần hỗ trợ.
        </p>
        <Link
          href={ROUTES.myExams}
          className="mt-1 text-sm font-semibold text-primary hover:underline"
        >
          Về đề thi của tôi
        </Link>
      </div>
    );
  }

  const handleCreate = async (values: ExamEditorValues) => {
    const { data } = await request.post<{ status?: string }>("examples", {
      name: values.name,
      credits: values.credits,
      sector: values.sector,
      // Gửi object (server lưu thành các bảng phần / câu hỏi / đáp án, tự đếm số câu).
      question: values.parts,
      ...(values.image && { image: values.image }),
    });
    if (data.status === "pending") {
      return "Đã gửi đề! Đề sẽ hiện công khai sau khi được quản trị viên duyệt.";
    }
  };

  return (
    <ExamEditor
      isNew
      defaultMode="text"
      initial={{ name: "", credits: "", sector: null, image: "", parts: [] }}
      onSave={handleCreate}
    />
  );
}
