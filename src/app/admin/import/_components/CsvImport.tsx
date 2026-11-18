"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faCircleExclamation,
  faCircleXmark,
  faClock,
  faFileArrowDown,
  faFileCsv,
  faPenToSquare,
  faPlay,
  faRotateLeft,
  faSpinner,
  faStop,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import Link from "next/link";
import {
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";

import SelectField from "@/components/SelectField";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { Sector } from "@/types/exam";

import { fieldClass, formatNumber, Panel } from "../../_components/ui";
import { readCsvFile } from "../_lib/parseCsv";
import {
  MAX_FILE_EXAMS,
  MAX_EXAM_QUESTIONS,
  parseExamCsv,
  toRequestParts,
  type CsvExam,
  type CsvParseResult,
} from "../_lib/parseExamCsv";
import CsvGuide from "./CsvGuide";
import ExamPreview from "./ExamPreview";

const TEMPLATE_URL = "/templates/mau-nhap-de-thi.csv";
const GUIDE_URL = "/templates/huong-dan-csv-cho-ai.md";
const CSV_EXT = /\.(csv|tsv|txt)$/i;
const MAX_FILE_MB = 20;
const MAX_ERRORS_SHOWN = 50;
/** Chờ khi bị giới hạn tần suất (429) mà server không gửi Retry-After. */
const DEFAULT_RETRY_SECONDS = 60;

type Created = { slug: string; name: string; questions: number };

type Status =
  | { state: "running" }
  | { state: "waiting"; seconds: number }
  | ({ state: "done" } & Created)
  | { state: "error"; reason: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();

const apiError = (error: unknown, fallback: string) => {
  if (
    !isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(
      error,
    )
  ) {
    return fallback;
  }
  if (error.response?.status === 429)
    return "Thao tác quá nhanh, thử lại sau ít phút";
  const data = error.response?.data;
  return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ngành ghi trong file (tên hoặc slug) → ngành; trống thì dùng ngành mặc định. */
function resolveSector(
  raw: string | undefined,
  sectors: Sector[],
  fallback: string,
): { sector?: Sector; error?: string } {
  if (!raw) {
    const sector = sectors.find((s) => s.slug === fallback);
    return sector ? { sector } : { error: "Chưa có ngành" };
  }
  const key = norm(raw);
  const sector = sectors.find((s) => s.slug === raw || norm(s.name) === key);
  return sector ? { sector } : { error: `Không có ngành "${raw}"` };
}

/**
 * Nhập đề từ file CSV (administrator): đọc file ngay trên trình duyệt → báo lỗi từng
 * dòng + xem trước → tạo đề (server kiểm tra lại như trang tạo đề).
 * File có cột "Đề" → nhiều đề: tạo lần lượt từng đề, đề có lỗi bị bỏ qua.
 */
export default function CsvImport({ sectors }: { sectors: Sector[] }) {
  const { showToast } = useGlobalContext();
  const inputRef = useRef<HTMLInputElement>(null);
  const stopRef = useRef(false);
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [result, setResult] = useState<CsvParseResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState(0);

  // Một đề.
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);

  // Dùng chung: ngành / tín chỉ (nhiều đề: mặc định cho đề không ghi trong file).
  const [sector, setSector] = useState("");
  const [credits, setCredits] = useState("3");

  // Nhiều đề.
  const [running, setRunning] = useState(false);
  const [statuses, setStatuses] = useState<Record<number, Status>>({});

  const reset = () => {
    setFileName("");
    setResult(null);
    setReadError(null);
    setCreateError(null);
    setCreated(null);
    setStatuses({});
    setSelected(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const loadFile = async (file?: File | null) => {
    if (!file || running) return;
    reset();
    if (!CSV_EXT.test(file.name)) {
      setReadError(
        "Chỉ nhận file CSV (.csv / .tsv) — file Excel hãy lưu lại dạng CSV UTF-8.",
      );
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setReadError(`File lớn hơn ${MAX_FILE_MB}MB.`);
      return;
    }
    setFileName(file.name);
    setReading(true);
    try {
      setResult(parseExamCsv(await readCsvFile(file)));
      setName(file.name.replace(CSV_EXT, "").trim().slice(0, 255));
    } catch (error) {
      console.error(error);
      setReadError("Không đọc được file — file hỏng hoặc không phải CSV.");
    } finally {
      setReading(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    loadFile(e.dataTransfer.files?.[0]);
  };

  const multi = !!result?.multi;
  const single = !multi ? result?.exams[0] : undefined;
  const canCreateSingle =
    !!single && single.total > 0 && result!.errors.length === 0;

  /** Nhiều đề: ngành + đề nào tạo được. */
  const plan = useMemo(
    () =>
      (multi ? result!.exams : []).map((exam) => {
        const { sector: s, error } = resolveSector(
          exam.sector,
          sectors,
          sector,
        );
        const reason =
          exam.errorCount > 0
            ? `${formatNumber(exam.errorCount)} dòng lỗi`
            : error;
        return { exam, sector: s, reason };
      }),
    [multi, result, sectors, sector],
  );
  const ready = plan.filter((p) => !p.reason);
  const summary = Object.values(statuses).reduce<Record<string, number>>(
    (acc, s) => ({ ...acc, [s.state]: (acc[s.state] ?? 0) + 1 }),
    {},
  );
  const preview: CsvExam | undefined = multi ? result?.exams[selected] : single;

  const post = (exam: CsvExam, examName: string, sectorSlug: string) =>
    request.post<Created>(
      "admin/import/csv",
      {
        name: examName,
        sector: sectorSlug,
        credits: exam.credits ?? Number(credits),
        question: toRequestParts(exam.parts),
        source_file: fileName,
      },
      { timeout: 120_000 },
    );

  const createSingle = async (e: FormEvent) => {
    e.preventDefault();
    if (!single || !canCreateSingle || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const { data } = await post(single, name.trim(), sector);
      setCreated(data);
      showToast(`Đã tạo đề "${data.name}"`, { type: "success" });
    } catch (error) {
      setCreateError(apiError(error, "Không tạo được đề"));
    } finally {
      setCreating(false);
    }
  };

  const createMany = async () => {
    if (!ready.length || running) return;
    stopRef.current = false;
    setRunning(true);
    setStatuses({});
    const set = (i: number, status: Status) =>
      setStatuses((s) => ({ ...s, [i]: status }));

    for (const { exam, sector: s } of ready) {
      if (stopRef.current) break;
      const i = result!.exams.indexOf(exam);
      // Bị giới hạn tần suất → chờ rồi thử lại chính đề đó.
      for (;;) {
        set(i, { state: "running" });
        try {
          const { data } = await post(exam, exam.name, s!.slug);
          set(i, { state: "done", ...data });
          break;
        } catch (error) {
          const res = isAxiosError(error) ? error.response : undefined;
          if (res?.status !== 429) {
            set(i, {
              state: "error",
              reason: apiError(error, "Lỗi không xác định"),
            });
            break;
          }
          const retry = Number(res.headers?.["retry-after"]);
          let seconds =
            Number.isFinite(retry) && retry > 0 ? retry : DEFAULT_RETRY_SECONDS;
          while (seconds > 0 && !stopRef.current) {
            set(i, { state: "waiting", seconds });
            await sleep(1000);
            seconds--;
          }
          if (stopRef.current) {
            set(i, { state: "error", reason: "Đã dừng" });
            break;
          }
        }
      }
    }
    setRunning(false);
    showToast("Đã chạy xong danh sách đề", { type: "success" });
  };

  const examLabel = (exam?: string) =>
    exam ? <b className="text-xs">[{exam}]</b> : null;

  return (
    <div className="grid grid-cols-[22rem_1fr] items-start gap-5 xsm:grid-cols-1">
      <div className="flex flex-col gap-5">
        {/* ---------- 1. File ---------- */}
        <Panel
          title="1. File CSV"
          extra={
            <span className="flex items-center gap-3">
              <a
                href={TEMPLATE_URL}
                download
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <FontAwesomeIcon icon={faFileArrowDown} className="text-xs" />
                <span className="text-xs">File mẫu</span>
              </a>
              {/* Đặc tả đầy đủ để đưa cho AI / script tạo file CSV. */}
              <a
                href={GUIDE_URL}
                download
                title="Đặc tả định dạng CSV — đưa cho AI để tạo file đúng chuẩn"
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <FontAwesomeIcon icon={faFileArrowDown} className="text-xs" />
                <span className="text-xs">Hướng dẫn cho AI</span>
              </a>
            </span>
          }
        >
          <div className="flex flex-col gap-3 p-5 xsm:p-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-disable px-4 py-7 text-center transition-colors hover:border-primary/60 hover:bg-primary/5",
                dragging && "border-primary bg-primary/8",
                running && "pointer-events-none opacity-60",
              )}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/12 text-lg text-emerald-600 dark:text-emerald-400">
                <FontAwesomeIcon icon={faFileCsv} />
              </span>
              <span className="text-sm font-semibold">
                {reading
                  ? "Đang đọc file..."
                  : fileName || "Chọn hoặc kéo file .csv vào đây"}
              </span>
              <span className="text-xs text-text/55">
                Mỗi dòng 1 câu · tối đa {formatNumber(MAX_EXAM_QUESTIONS)} câu /
                đề · {formatNumber(MAX_FILE_EXAMS)} đề · {MAX_FILE_MB}MB
              </span>
              <input
                ref={inputRef}
                type="file"
                disabled={running}
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
                className="sr-only"
                onChange={(e) => loadFile(e.target.files?.[0])}
              />
            </label>
            {fileName && !reading && !running && (
              <button
                type="button"
                onClick={reset}
                className="flex items-center justify-center gap-1.5 self-center text-xs font-semibold text-text/60 hover:text-text"
              >
                <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                <span className="text-xs">Chọn file khác</span>
              </button>
            )}
            {readError && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                {readError}
              </p>
            )}
            <CsvGuide />
          </div>
        </Panel>

        {/* ---------- Lỗi ---------- */}
        {result && result.errors.length > 0 && (
          <Panel
            title={`Lỗi cần sửa (${formatNumber(result.errors.length)})`}
            className="border-rose-500/40"
          >
            <ul className="flex max-h-[24rem] flex-col gap-1.5 overflow-y-auto p-4">
              {result.errors.slice(0, MAX_ERRORS_SHOWN).map((err, i) => (
                <li
                  key={i}
                  className="flex gap-2 rounded-lg bg-rose-500/8 px-3 py-2"
                >
                  <FontAwesomeIcon
                    icon={faCircleXmark}
                    className="mt-0.5 text-xs text-rose-500"
                  />
                  <span className="text-xs">
                    <b className="text-xs">Dòng {err.row}:</b>{" "}
                    {examLabel(err.exam)} {err.message}
                  </span>
                </li>
              ))}
              {result.errors.length > MAX_ERRORS_SHOWN && (
                <li className="px-3 text-xs text-text/55">
                  … và {result.errors.length - MAX_ERRORS_SHOWN} lỗi nữa
                </li>
              )}
            </ul>
            <p className="border-t border-solid border-disable px-4 py-3 text-xs text-text/60">
              {multi
                ? "Đề có lỗi sẽ bị bỏ qua, các đề khác vẫn tạo được. Sửa file rồi chọn lại để nhập nốt."
                : "Sửa trong file rồi chọn lại file."}
            </p>
          </Panel>
        )}

        {/* ---------- 2. Tạo một đề ---------- */}
        {canCreateSingle && (
          <Panel title="2. Tạo đề">
            {created ? (
              <div className="flex flex-col gap-3 p-5 xsm:p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  <FontAwesomeIcon icon={faCheck} />
                  Đã tạo đề &quot;{created.name}&quot; (
                  {formatNumber(created.questions)} câu)
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={ROUTES.adminEditExam(created.slug)}
                    className="flex h-9 items-center gap-2 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white hover:brightness-95"
                  >
                    <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                    <span className="text-xs">Sửa đề</span>
                  </Link>
                  <Link
                    href={ROUTES.examDetail(created.slug)}
                    target="_blank"
                    className="flex h-9 items-center gap-2 rounded-xl border border-solid border-disable px-3.5 text-xs font-semibold hover:border-primary hover:text-primary"
                  >
                    <FontAwesomeIcon
                      icon={faArrowUpRightFromSquare}
                      className="text-xs"
                    />
                    <span className="text-xs">Xem đề</span>
                  </Link>
                  <button
                    type="button"
                    onClick={reset}
                    className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-solid border-disable px-3.5 text-xs font-semibold hover:border-primary hover:text-primary"
                  >
                    <span className="text-xs">Nhập file khác</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={createSingle}
                className="flex flex-col gap-4 p-5 xsm:p-4"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Tên đề</span>
                  <input
                    required
                    value={name}
                    maxLength={255}
                    onChange={(e) => setName(e.target.value)}
                    className={fieldClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Ngành</span>
                  <SelectField
                    value={sector}
                    onChange={setSector}
                    ariaLabel="Ngành"
                    options={[
                      { value: "", label: "Chọn ngành" },
                      ...sectors.map((s) => ({ value: s.slug, label: s.name })),
                    ]}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Số tín chỉ</span>
                  <input
                    required
                    type="number"
                    min={0}
                    max={100}
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    className={fieldClass}
                  />
                </label>
                {createError && (
                  <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                    {createError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={creating || !name.trim() || !sector}
                  className="h-10 cursor-pointer rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating
                    ? "Đang tạo đề..."
                    : `Tạo đề (${formatNumber(single.total)} câu)`}
                </button>
                <p className="text-xs text-text/50">
                  Đề được tạo dưới tài khoản của bạn; sửa lại được ở trang Đề
                  thi.
                </p>
              </form>
            )}
          </Panel>
        )}

        {/* ---------- 2. Tạo nhiều đề ---------- */}
        {multi && result!.exams.length > 0 && (
          <Panel title="2. Tạo đề">
            <div className="flex flex-col gap-4 p-5 xsm:p-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Ngành mặc định</span>
                <SelectField
                  value={sector}
                  disabled={running}
                  onChange={setSector}
                  ariaLabel="Ngành mặc định"
                  options={[
                    { value: "", label: "Chỉ dùng ngành ghi trong file" },
                    ...sectors.map((s) => ({ value: s.slug, label: s.name })),
                  ]}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Tín chỉ mặc định</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={credits}
                  disabled={running}
                  onChange={(e) => setCredits(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <p className="text-xs text-text/55">
                Dùng cho đề không ghi Ngành / Tín chỉ trong file.{" "}
                {plan.length - ready.length > 0 &&
                  `${formatNumber(plan.length - ready.length)} đề lỗi hoặc thiếu ngành sẽ bị bỏ qua.`}
              </p>
              {running ? (
                <button
                  type="button"
                  onClick={() => (stopRef.current = true)}
                  className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 text-sm font-semibold text-white hover:brightness-95"
                >
                  <FontAwesomeIcon icon={faStop} className="text-xs" />
                  <span className="text-sm">Dừng sau đề hiện tại</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={createMany}
                  disabled={!ready.length || summary.done > 0}
                  className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FontAwesomeIcon icon={faPlay} className="text-xs" />
                  <span className="text-sm">
                    Tạo {formatNumber(ready.length)} đề
                  </span>
                </button>
              )}
              {Object.keys(statuses).length > 0 && (
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-semibold text-emerald-600">
                    {summary.done ?? 0} đã tạo
                  </span>
                  <span className="rounded-full bg-rose-500/12 px-2.5 py-1 font-semibold text-rose-600">
                    {summary.error ?? 0} lỗi
                  </span>
                </div>
              )}
              {!running && summary.done > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  className="h-9 cursor-pointer rounded-xl border border-solid border-disable text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  Nhập file khác
                </button>
              )}
            </div>
          </Panel>
        )}
      </div>

      <div className="flex flex-col gap-5">
        {/* ---------- Danh sách đề (nhiều đề) ---------- */}
        {multi && plan.length > 0 && (
          <Panel title={`${formatNumber(plan.length)} đề trong file`}>
            <ul className="max-h-[28rem] divide-y divide-solid divide-disable overflow-y-auto">
              {plan.map(({ exam, sector: s, reason }, i) => {
                const st = statuses[i];
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => setSelected(i)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left hover:bg-theme xsm:px-4",
                        selected === i && "bg-primary/6",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {exam.name}
                        </p>
                        <p className="truncate text-xs text-text/50">
                          {s?.name ?? exam.sector ?? "—"} ·{" "}
                          {exam.credits ?? credits} tín chỉ ·{" "}
                          {formatNumber(exam.total)} câu · dòng {exam.row}
                        </p>
                      </div>
                      <div className="max-w-[45%] shrink-0 text-right text-xs">
                        {reason ? (
                          <span className="text-rose-600">{reason}</span>
                        ) : !st ? (
                          <span className="text-text/40">Chờ</span>
                        ) : st.state === "running" ? (
                          <span className="flex items-center justify-end gap-1.5 text-primary">
                            <FontAwesomeIcon
                              icon={faSpinner}
                              className="animate-spin text-xs"
                            />
                            <span className="text-xs">Đang tạo...</span>
                          </span>
                        ) : st.state === "waiting" ? (
                          <span className="flex items-center justify-end gap-1.5 text-amber-700 dark:text-amber-400">
                            <FontAwesomeIcon
                              icon={faClock}
                              className="text-xs"
                            />
                            <span className="text-xs">
                              Chờ giới hạn · {st.seconds}s
                            </span>
                          </span>
                        ) : st.state === "done" ? (
                          <Link
                            href={ROUTES.adminEditExam(st.slug)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-end gap-1.5 text-emerald-600 hover:underline"
                          >
                            <FontAwesomeIcon
                              icon={faCheck}
                              className="text-xs"
                            />
                            <span className="text-xs">
                              {formatNumber(st.questions)} câu
                            </span>
                            <FontAwesomeIcon
                              icon={faArrowUpRightFromSquare}
                              className="text-[0.625rem]"
                            />
                          </Link>
                        ) : (
                          <span className="flex items-center justify-end gap-1.5 text-rose-600">
                            <FontAwesomeIcon
                              icon={faCircleExclamation}
                              className="text-xs"
                            />
                            <span className="text-xs">{st.reason}</span>
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}

        {/* ---------- Xem trước ---------- */}
        <Panel
          title={multi && preview ? `Xem trước: ${preview.name}` : "Xem trước"}
          extra={
            fileName &&
            !multi && (
              <span className="max-w-[60%] truncate text-xs text-text/55">
                {fileName}
              </span>
            )
          }
        >
          {!preview || preview.total === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <FontAwesomeIcon icon={faFileCsv} />
              </span>
              <p className="text-sm font-semibold">Chưa có câu hỏi</p>
              <p className="text-xs text-text/55">
                Chọn file CSV theo mẫu để xem trước nội dung đề.
              </p>
            </div>
          ) : (
            <ExamPreview exam={preview} />
          )}
        </Panel>
      </div>
    </div>
  );
}
