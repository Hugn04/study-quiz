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
} from "../../../_components/exam-editor/ExamEditor";

export default function EditExample() {
  const { subject } = useParams<{ subject: string }>();
  const { user } = useAuth();
  const { showToast } = useGlobalContext();
  const router = useRouter();
  const [initial, setInitial] = useState<ExamEditorInitial>();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: contest } = await request.get<Contest>(
          `examples/${subject}`,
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
        router.push(ROUTES.myExam);
      }
    };
    fetchData();
    // Chỉ tải lại khi đổi đề.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject]);

  if (!initial) {
    return (
      <div className="flex h-full w-full items-center justify-center py-10">
        <Loading />
      </div>
    );
  }

  const handleSave = async (values: ExamEditorValues) => {
    await request.put(`examples/${subject}`, {
      name: values.name,
      sector: values.sector,
      credits: values.credits,
      question: values.parts,
      // null = bỏ ảnh bìa → server xoá ảnh cũ trên Cloudinary.
      image: values.image || null,
    });
  };

  // key: đổi đề → dựng lại editor với dữ liệu mới.
  return <ExamEditor key={subject} initial={initial} onSave={handleSave} />;
}
