"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import type { Contest } from "@/types/exam";
import extractExample from "@/utils/extractExample";

import ExamEditor, {
  type ExamEditorInitial,
  type ExamEditorValues,
} from "@/components/exam-editor/ExamEditor";

export default function EditExample() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { showToast } = useGlobalContext();
  const router = useRouter();
  const [initial, setInitial] = useState<ExamEditorInitial>();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: contest } = await request.get<Contest>(
          `examples/${slug}`,
        );
        // API chi tiết đề dùng chung cho mọi người → tự kiểm tra quyền sửa ở client
        // (server vẫn chặn PUT nếu không phải chủ đề).
        if (contest.user_id !== user?.id) throw new Error("not owner");
        const info = extractExample(contest);
        setInitial({
          name: info.name,
          credits: String(info.credits ?? ""),
          sector: info.sector,
          image: info.image || "",
          parts: contest.question,
        });
      } catch (error) {
        console.log(error);
        showToast("Bạn không có quyền sửa đề thi này !");
        router.push(ROUTES.myExams);
      }
    };
    fetchData();
    // Chỉ tải lại khi đổi đề.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!initial) {
    return (
      <div className="flex h-full w-full items-center justify-center py-10">
        <Loading />
      </div>
    );
  }

  const handleSave = async (values: ExamEditorValues) => {
    const { data } = await request.put<{ status?: string }>(
      `examples/${slug}`,
      {
        name: values.name,
        sector: values.sector,
        credits: values.credits,
        question: values.parts,
        // null = bỏ ảnh bìa → server xoá ảnh cũ trên Cloudinary.
        image: values.image || null,
      },
    );
    if (data.status === "pending") {
      return "Đã lưu! Đề được gửi duyệt lại, sẽ hiện công khai sau khi được duyệt.";
    }
  };

  // key: đổi đề → dựng lại editor với dữ liệu mới.
  return <ExamEditor key={slug} initial={initial} onSave={handleSave} />;
}
