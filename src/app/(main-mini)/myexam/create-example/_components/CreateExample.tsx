"use client";

import { faCloudArrowDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { PartQuestion } from "@/types/exam";
import convertExampleToText from "@/utils/convertExampleToText";

import ExamEditor, {
  type ExamEditorValues,
} from "../../_components/exam-editor/ExamEditor";

const CLONE_SOURCES = ["EDUQUIZ", "PESTHUBT"] as const;

/** Lấy đề từ nguồn ngoài theo key (chỉ tài khoản role "not-admin" như bản cũ). */
function CloneFromSource({ onText }: { onText: (text: string) => void }) {
  const { toastPromise } = useGlobalContext();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [source, setSource] =
    useState<(typeof CLONE_SOURCES)[number]>("EDUQUIZ");
  const [loading, setLoading] = useState(false);

  const handleClone = async () => {
    if (!key.trim() || loading) return;
    setLoading(true);
    const toastClone = toastPromise("Đang lấy dữ liệu...");
    try {
      const { data } = await request.get<PartQuestion[]>(
        `eduquiz-exams/${encodeURIComponent(key.trim())}`,
        { params: { type: source } },
      );
      onText(convertExampleToText(data));
      toastClone.success("Lấy dữ liệu thành công!");
      setOpen(false);
    } catch {
      toastClone.error("Không có đề thi nào với key trên");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-3 text-text transition-colors hover:bg-theme"
        >
          <FontAwesomeIcon className="text-sm" icon={faCloudArrowDown} />
          <span className="text-sm font-medium">Lấy đề</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="flex w-72 flex-col gap-3 rounded-lg border border-solid border-disable bg-surface p-4 text-text shadow-[0_8px_24px_-6px_rgba(0,0,0,0.18)]"
      >
        <div className="flex rounded-lg bg-theme p-0.5">
          {CLONE_SOURCES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSource(item)}
              className={cn(
                "h-7 flex-1 cursor-pointer rounded-md border-none transition-colors",
                source === item
                  ? "bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "bg-transparent text-text/60",
              )}
            >
              <span className="text-xs font-medium">{item}</span>
            </button>
          ))}
        </div>
        <input
          value={key}
          onChange={(e) => setKey(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleClone()}
          placeholder="Nhập key đề thi"
          className="h-10 w-full rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
        />
        <button
          type="button"
          onClick={handleClone}
          disabled={!key.trim() || loading}
          className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border-none bg-primary text-white disabled:cursor-default disabled:opacity-60"
        >
          {loading && <Spinner className="size-3.5" />}
          <span className="text-sm font-semibold">Lấy đề</span>
        </button>
      </PopoverContent>
    </Popover>
  );
}

export default function CreateExample() {
  const { user } = useAuth();

  const handleCreate = async (values: ExamEditorValues) => {
    await request.post("examples", {
      name: values.name,
      credits: values.credits,
      sector: values.sector,
      // Gửi object (server lưu thành các bảng phần / câu hỏi / đáp án, tự đếm số câu).
      question: values.parts,
      ...(values.image && { image: values.image }),
    });
  };

  return (
    <ExamEditor
      isNew
      defaultMode="text"
      initial={{ name: "", credits: "", sector: null, image: "", parts: [] }}
      onSave={handleCreate}
      textActions={
        user?.role === "not-admin"
          ? (replaceText) => <CloneFromSource onText={replaceText} />
          : undefined
      }
    />
  );
}
