"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faCloudArrowDown,
  faPenToSquare,
  faShieldHalved,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import ROUTES from "@/configs/routes";
import { stripHtml } from "@/configs/seo";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { Sector } from "@/types/exam";
import { isAdministrator } from "@/utils/roleController";
import SelectField from "@/components/SelectField";

import BatchImport from "./BatchImport";
import CsvImport from "./CsvImport";
import {
  fieldClass,
  formatNumber,
  PageHeader,
  Panel,
} from "../../_components/ui";

const SOURCES = [
  { value: "MAIN", label: "Nguồn chính" },
  { value: "PESTHUBT", label: "PESTHUBT" },
] as const;

type Source = (typeof SOURCES)[number]["value"];

type ImportedQuestion = {
  type: string;
  name: string;
  explanation?: string;
  img?: { url: string }[];
  answers: { option: string; is_correct: boolean }[];
};

type ImportResult = {
  exam_id: number | null;
  parts: { name: string; questions: ImportedQuestion[] }[];
  total: number;
  images_dropped: number;
};

/** Nội dung từ nguồn ngoài: chỉ hiện chữ thuần ở bản xem trước (không render HTML lạ). */
const plain = (html: string) => stripHtml(html).replace(/\s+/g, " ").trim();

const apiError = (error: unknown, fallback: string) => {
  if (
    !isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(
      error,
    )
  ) {
    return fallback;
  }
  const data = error.response?.data;
  if (error.response?.status === 429)
    return "Thao tác quá nhanh, thử lại sau ít phút";
  return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
};

const PREVIEW_PER_PART = 5;

export default function AdminImport() {
  const { user } = useAuth();
  const { showToast } = useGlobalContext();
  const [source, setSource] = useState<Source>("MAIN");
  const [key, setKey] = useState("");
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fetchedKey, setFetchedKey] = useState("");

  const [sectors, setSectors] = useState<Sector[]>([]);
  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [credits, setCredits] = useState("3");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{
    slug: string;
    name: string;
    images: { moved: number; kept: number; removed: number };
  } | null>(null);
  const [fetchedSource, setFetchedSource] = useState<Source>("MAIN");

  const [mode, setMode] = useState<"single" | "batch" | "csv">("single");
  const allowed = isAdministrator(user?.role);

  useEffect(() => {
    if (!allowed) return;
    request
      .get<Sector[]>("sectors")
      .then(({ data }) => setSectors(data))
      .catch(() => {});
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-xl text-violet-500">
          <FontAwesomeIcon icon={faShieldHalved} />
        </span>
        <h1 className="text-lg font-semibold">
          Chỉ quản trị viên được lấy đề từ nguồn ngoài
        </h1>
      </div>
    );
  }

  const fetchExam = async (e: FormEvent) => {
    e.preventDefault();
    const k = key.trim();
    if (!k || fetching) return;
    setFetching(true);
    setError(null);
    setCreated(null);
    try {
      const { data } = await request.get<ImportResult>("admin/import/source", {
        params: { key: k, source },
        timeout: 60_000,
      });
      setResult(data);
      setFetchedKey(k);
      setFetchedSource(source);
      // Tên đề do người nhập tự đặt (không tự sinh theo nguồn + key).
      setName("");
    } catch (err) {
      setResult(null);
      setError(apiError(err, "Không lấy được đề"));
    } finally {
      setFetching(false);
    }
  };

  const createExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!result || creating) return;
    setCreating(true);
    try {
      const { data } = await request.post<{
        slug: string;
        name: string;
        images: { moved: number; kept: number; removed: number };
      }>(
        "admin/import/source",
        {
          key: fetchedKey,
          source: fetchedSource,
          name: name.trim(),
          credits: Number(credits),
          sector,
        },
        { timeout: 600_000 },
      );
      setCreated({ slug: data.slug, name: data.name, images: data.images });
      showToast(`Đã tạo đề "${data.name}"`, { type: "success" });
    } catch (err) {
      showToast(apiError(err, "Tạo đề thất bại"));
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Lấy đề"
        description={
          mode === "csv"
            ? "Nhập đề từ file CSV theo file mẫu: mỗi dòng 1 câu một đáp án (bao nhiêu đáp án cũng được), nhiều đề trong 1 file."
            : "Lấy đề từ Nguồn chính / PESTHUBT theo key rồi tạo thành đề thi của bạn."
        }
        actions={
          <div className="flex rounded-xl border border-solid border-disable bg-surface p-1">
            {(
              [
                ["single", "Một đề"],
                ["batch", "Nhiều đề"],
                ["csv", "File CSV"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "h-8 cursor-pointer rounded-lg px-3.5 text-xs font-semibold transition-colors",
                  mode === value
                    ? "bg-primary text-white"
                    : "text-text/65 hover:text-text",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {mode === "csv" ? (
        <CsvImport sectors={sectors} />
      ) : mode === "batch" ? (
        <BatchImport sectors={sectors} />
      ) : (
        <div className="grid grid-cols-[22rem_1fr] items-start gap-5 xsm:grid-cols-1">
          <div className="flex flex-col gap-5">
            {/* ---------- 1. Lấy đề ---------- */}
            <Panel title="1. Nguồn đề">
              <form
                onSubmit={fetchExam}
                className="flex flex-col gap-4 p-5 xsm:p-4"
              >
                <div className="flex rounded-xl bg-theme p-1">
                  {SOURCES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      aria-pressed={source === s.value}
                      onClick={() => setSource(s.value)}
                      className={cn(
                        "h-8 flex-1 cursor-pointer rounded-lg text-sm font-semibold transition-colors",
                        source === s.value
                          ? "bg-surface text-primary shadow-sm"
                          : "text-text/60 hover:text-text",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Key đề</span>
                  <input
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    maxLength={50}
                    placeholder="Vd: 13995"
                    className={fieldClass}
                  />
                  <span className="text-xs text-text/50">
                    Mã số đề trên{" "}
                    {source === "MAIN" ? "Nguồn chính" : "PESTHUBT"}.
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={!key.trim() || fetching}
                  className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FontAwesomeIcon
                    icon={faCloudArrowDown}
                    className={cn("text-xs", fetching && "animate-bounce")}
                  />
                  <span className="text-sm">
                    {fetching ? "Đang lấy đề..." : "Lấy đề"}
                  </span>
                </button>
                {error && (
                  <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-600">
                    {error}
                  </p>
                )}
              </form>
            </Panel>

            {/* ---------- 2. Tạo đề ---------- */}
            {result && (
              <Panel title="2. Tạo đề thi">
                {created ? (
                  <div className="flex flex-col items-center gap-3 p-6 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-500">
                      <FontAwesomeIcon icon={faCheck} />
                    </span>
                    <p className="text-sm font-semibold">
                      Đã tạo &quot;{created.name}&quot;
                    </p>
                    {created.images.moved +
                      created.images.kept +
                      created.images.removed >
                      0 && (
                      <p className="text-xs text-text/60">
                        Ảnh: {created.images.moved} đã chuyển về Cloudinary
                        {created.images.removed > 0 &&
                          ` · ${created.images.removed} ảnh hỏng đã gỡ`}
                        {created.images.kept > 0 &&
                          ` · ${created.images.kept} ảnh giữ link gốc (quá nặng)`}
                      </p>
                    )}
                    <div className="flex flex-wrap justify-center gap-2">
                      <Link
                        href={ROUTES.adminEditExam(created.slug)}
                        className="flex h-9 items-center gap-2 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white"
                      >
                        <FontAwesomeIcon
                          icon={faPenToSquare}
                          className="text-xs"
                        />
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
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={createExam}
                    className="flex flex-col gap-4 p-5 xsm:p-4"
                  >
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium">Tên đề</span>
                      <input
                        required
                        autoFocus
                        value={name}
                        maxLength={255}
                        placeholder="Nhập tên đề"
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
                          ...sectors.map((s) => ({
                            value: s.slug,
                            label: s.name,
                          })),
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
                    <button
                      type="submit"
                      disabled={creating || !name.trim() || !sector}
                      className="h-10 cursor-pointer rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {creating
                        ? "Đang tạo và chuyển ảnh..."
                        : `Tạo đề (${formatNumber(result.total)} câu)`}
                    </button>
                    <p className="text-xs text-text/50">
                      Đề được tạo dưới tài khoản của bạn; sửa lại được ở trang
                      Đề thi.
                    </p>
                  </form>
                )}
              </Panel>
            )}
          </div>

          {/* ---------- Xem trước ---------- */}
          <Panel
            title="Xem trước"
            extra={
              result && (
                <span className="text-xs text-text/55">
                  {SOURCES.find((s) => s.value === source)?.label} #{fetchedKey}
                </span>
              )
            }
          >
            {!result ? (
              <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FontAwesomeIcon icon={faCloudArrowDown} />
                </span>
                <p className="text-sm font-semibold">Chưa có đề</p>
                <p className="text-xs text-text/55">
                  Nhập key và bấm &quot;Lấy đề&quot; để xem nội dung.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 p-5 xsm:p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {formatNumber(result.parts.length)} phần
                  </span>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {formatNumber(result.total)} câu hỏi
                  </span>
                  {result.images_dropped > 0 && (
                    <span className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                      <FontAwesomeIcon
                        icon={faTriangleExclamation}
                        className="text-[0.6875rem]"
                      />
                      <span className="text-xs">
                        {result.images_dropped} ảnh không tải được sẽ bị bỏ
                      </span>
                    </span>
                  )}
                </div>

                {result.parts.map((part, pi) => (
                  <section key={pi} className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold">
                      {part.name}{" "}
                      <span className="text-xs font-normal text-text/50">
                        · {formatNumber(part.questions.length)} câu
                      </span>
                    </h3>
                    <ol className="flex flex-col gap-2">
                      {part.questions
                        .slice(0, PREVIEW_PER_PART)
                        .map((q, qi) => (
                          <li
                            key={qi}
                            className="rounded-xl border border-solid border-disable p-3"
                          >
                            <p className="text-sm font-medium">
                              <span className="text-sm text-text/45">
                                Câu {qi + 1}.{" "}
                              </span>
                              {plain(q.name) || "(câu hỏi chỉ có ảnh)"}
                            </p>
                            <ul className="mt-2 grid grid-cols-2 gap-1.5 xsm:grid-cols-1">
                              {q.answers.map((a, ai) => (
                                <li
                                  key={ai}
                                  className={cn(
                                    "flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-xs",
                                    a.is_correct
                                      ? "bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-400"
                                      : "bg-theme text-text/70",
                                  )}
                                >
                                  {a.is_correct && (
                                    <FontAwesomeIcon
                                      icon={faCheck}
                                      className="mt-0.5 text-[0.625rem]"
                                    />
                                  )}
                                  <span className="text-xs">
                                    {plain(a.option)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </li>
                        ))}
                    </ol>
                    {part.questions.length > PREVIEW_PER_PART && (
                      <p className="text-center text-xs text-text/50">
                        … và{" "}
                        {formatNumber(part.questions.length - PREVIEW_PER_PART)}{" "}
                        câu nữa
                      </p>
                    )}
                  </section>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
