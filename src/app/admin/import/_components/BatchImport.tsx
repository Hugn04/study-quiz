"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faCircleExclamation,
  faCopy,
  faForwardStep,
  faPlay,
  faSpinner,
  faStop,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { cn } from "@/lib/utils";
import type { Sector } from "@/types/exam";
import SelectField from "@/components/SelectField";

import { fieldClass, formatNumber, Panel } from "../../_components/ui";

type Source = "MAIN" | "PESTHUBT";

type Row = {
  line: number;
  key: string;
  sector: string;
  sectorName: string;
  name: string;
  error?: string;
};

type Status =
  | { state: "running" }
  | {
      state: "done";
      slug: string;
      questions: number;
      images: number;
      skippedImageQuestions: number;
    }
  | { state: "skipped"; reason: string; slug?: string }
  | { state: "error"; reason: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();

/**
 * Mỗi dòng: `key | tên đề | ngành` (ngăn cách bằng | hoặc tab). Tên đề bắt buộc; ngành
 * không bắt buộc (trống = ngành mặc định), nhận tên hoặc slug, không phân biệt dấu / hoa thường.
 */
function parse(text: string, sectors: Sector[], defaultSector: string): Row[] {
  const bySlug = new Map(sectors.map((s) => [s.slug, s]));
  const byName = new Map(sectors.map((s) => [norm(s.name), s]));
  const seen = new Set<string>();
  const rows: Row[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const cells = line.split(/\s*[|\t]\s*/).map((x) => x.trim());
    const [key = "", name = "", sectorText = ""] = cells;
    const found = sectorText
      ? (bySlug.get(sectorText) ?? byName.get(norm(sectorText)))
      : bySlug.get(defaultSector);
    const row: Row = {
      line: i + 1,
      key,
      sector: found?.slug ?? "",
      sectorName: found?.name ?? sectorText,
      name,
    };
    if (!/^[A-Za-z0-9_-]{1,50}$/.test(key)) row.error = "Key không hợp lệ";
    else if (!name) row.error = "Thiếu tên đề";
    else if (name.length > 255) row.error = "Tên đề dài quá 255 ký tự";
    else if (cells.length > 3)
      row.error = "Dư cột — mỗi dòng: key | tên đề | ngành";
    else if (!found)
      row.error = sectorText
        ? `Không có ngành "${sectorText}"`
        : "Chưa chọn ngành mặc định";
    else if (seen.has(key)) row.error = "Key bị lặp";
    seen.add(key);
    rows.push(row);
  });
  return rows;
}

const EXAMPLE = `# key | tên đề | ngành (ngành bỏ trống = ngành mặc định)
13995 | Tiếng Anh HA4 | Đại cương
20481 | Lập trình C cơ bản | cong-nghe-thong-tin
31002 | Kinh tế vi mô`;

/** Nhập nhiều đề: chạy lần lượt từng key, hiện kết quả từng dòng. */
export default function BatchImport({ sectors }: { sectors: Sector[] }) {
  const [source, setSource] = useState<Source>("MAIN");
  const [text, setText] = useState("");
  const [defaultSector, setDefaultSector] = useState("");
  const [credits, setCredits] = useState("3");
  const [maxImages, setMaxImages] = useState("5");
  const [skipImageQuestions, setSkipImageQuestions] = useState(false);
  const [running, setRunning] = useState(false);
  const [statuses, setStatuses] = useState<Record<number, Status>>({});
  const stopRef = useRef(false);

  const rows = useMemo(
    () => parse(text, sectors, defaultSector),
    [text, sectors, defaultSector],
  );
  const valid = rows.filter((r) => !r.error);
  const summary = Object.values(statuses).reduce(
    (acc, s) => ({ ...acc, [s.state]: (acc[s.state] ?? 0) + 1 }),
    {} as Record<string, number>,
  );

  const run = async () => {
    if (!valid.length || running) return;
    stopRef.current = false;
    setRunning(true);
    setStatuses({});
    for (const row of valid) {
      if (stopRef.current) break;
      setStatuses((s) => ({ ...s, [row.line]: { state: "running" } }));
      let status: Status;
      try {
        const { data } = await request.post<{
          slug: string;
          questions: number;
          skipped_image_questions?: number;
          images: { moved: number };
        }>(
          "admin/import/source",
          {
            key: row.key,
            source,
            sector: row.sector,
            name: row.name,
            credits: Number(credits) || 0,
            max_images: maxImages === "" ? null : Number(maxImages),
            skip_image_questions: skipImageQuestions,
          },
          { timeout: 600_000 },
        );
        status = {
          state: "done",
          slug: data.slug,
          questions: data.questions,
          images: data.images.moved,
          skippedImageQuestions: data.skipped_image_questions ?? 0,
        };
      } catch (err) {
        const res = isAxiosError<{
          message?: string;
          code?: string;
          slug?: string;
        }>(err)
          ? err.response
          : undefined;
        const msg =
          res?.status === 429
            ? "Quá nhiều yêu cầu, thử lại sau ít phút"
            : (res?.data?.message ?? "Lỗi không xác định");
        status =
          res?.data?.code === "duplicate" ||
          res?.data?.code === "too_many_images"
            ? { state: "skipped", reason: msg, slug: res.data.slug }
            : { state: "error", reason: msg };
        if (res?.status === 429) stopRef.current = true;
      }
      setStatuses((s) => ({ ...s, [row.line]: status }));
    }
    setRunning(false);
  };

  return (
    <div className="grid grid-cols-[22rem_1fr] items-start gap-5 xsm:grid-cols-1">
      <Panel title="Cài đặt">
        <div className="flex flex-col gap-4 p-5 xsm:p-4">
          <div className="flex rounded-xl bg-theme p-1">
            {(["MAIN", "PESTHUBT"] as const).map((s) => (
              <button
                key={s}
                type="button"
                disabled={running}
                aria-pressed={source === s}
                onClick={() => setSource(s)}
                className={cn(
                  "h-8 flex-1 cursor-pointer rounded-lg text-sm font-semibold transition-colors",
                  source === s
                    ? "bg-surface text-primary shadow-sm"
                    : "text-text/60 hover:text-text",
                )}
              >
                {s === "MAIN" ? "Nguồn chính" : "PESTHUBT"}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Ngành mặc định</span>
            <SelectField
              value={defaultSector}
              disabled={running}
              onChange={setDefaultSector}
              ariaLabel="Ngành mặc định"
              options={[
                { value: "", label: "Chỉ dùng ngành ghi trên từng dòng" },
                ...sectors.map((s) => ({ value: s.slug, label: s.name })),
              ]}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Số tín chỉ</span>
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
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Tối đa ảnh / đề</span>
              <input
                type="number"
                min={0}
                placeholder="Không giới hạn"
                value={maxImages}
                disabled={running}
                onChange={(e) => setMaxImages(e.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={skipImageQuestions}
              disabled={running}
              onChange={(e) => setSkipImageQuestions(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Bỏ các câu có ảnh</span>
              <span className="text-xs text-text/55">
                Câu có ảnh ở câu hỏi hoặc đáp án sẽ không được nhập; giới hạn
                ảnh / đề chỉ tính trên các câu còn lại.
              </span>
            </span>
          </label>
          <p className="text-xs text-text/55">
            Đề có nhiều ảnh hơn mức này sẽ bị bỏ qua. Đề đã nhập trước đó cũng
            tự bỏ qua để không bị trùng. Ảnh trong đề được chuyển về Cloudinary.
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
              onClick={run}
              disabled={!valid.length}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FontAwesomeIcon icon={faPlay} className="text-xs" />
              <span className="text-sm">
                Nhập {formatNumber(valid.length)} đề
              </span>
            </button>
          )}
          {Object.keys(statuses).length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-semibold text-emerald-600">
                {summary.done ?? 0} đã nhập
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-400">
                {summary.skipped ?? 0} bỏ qua
              </span>
              <span className="rounded-full bg-rose-500/12 px-2.5 py-1 font-semibold text-rose-600">
                {summary.error ?? 0} lỗi
              </span>
            </div>
          )}
        </div>
      </Panel>

      <div className="flex flex-col gap-5">
        <Panel
          title="Danh sách key"
          extra={
            !text && (
              <button
                type="button"
                onClick={() => setText(EXAMPLE)}
                className="flex cursor-pointer items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <FontAwesomeIcon icon={faCopy} className="text-[0.6875rem]" />
                <span className="text-xs">Dán mẫu</span>
              </button>
            )
          }
        >
          <div className="p-5 xsm:p-4">
            <textarea
              value={text}
              disabled={running}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              spellCheck={false}
              placeholder={EXAMPLE}
              className="w-full resize-y rounded-xl border border-solid border-disable bg-surface px-3 py-2 font-mono text-sm outline-none focus:border-primary"
            />
            <p className="mt-1.5 text-xs text-text/50">
              Mỗi dòng một đề:{" "}
              <code className="text-xs">key | tên đề | ngành</code>. Tên đề bắt
              buộc. Ngành ghi tên hoặc slug; bỏ trống thì dùng ngành mặc định.
              Dòng bắt đầu bằng # được bỏ qua.
            </p>
          </div>
        </Panel>

        {rows.length > 0 && (
          <Panel title={`${formatNumber(rows.length)} dòng`}>
            <ul className="divide-y divide-solid divide-disable">
              {rows.map((row) => {
                const st = statuses[row.line];
                return (
                  <li
                    key={row.line}
                    className="flex items-center gap-3 px-5 py-2.5 xsm:px-4"
                  >
                    <span className="w-6 shrink-0 text-right text-xs text-text/40 tabular-nums">
                      {row.line}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        <b className="text-sm font-semibold">
                          {row.key || "—"}
                        </b>
                        {row.name && (
                          <span className="text-sm text-text/70">
                            {" "}
                            · {row.name}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-text/50">
                        {row.sectorName || "—"}
                      </p>
                    </div>
                    <div className="max-w-[55%] shrink-0 text-right text-xs">
                      {row.error ? (
                        <span className="text-rose-600">{row.error}</span>
                      ) : !st ? (
                        <span className="text-text/40">Chờ</span>
                      ) : st.state === "running" ? (
                        <span className="flex items-center gap-1.5 text-primary">
                          <FontAwesomeIcon
                            icon={faSpinner}
                            className="animate-spin text-xs"
                          />
                          <span className="text-xs">Đang nhập...</span>
                        </span>
                      ) : st.state === "done" ? (
                        <Link
                          href={ROUTES.adminEditExam(st.slug)}
                          className="flex items-center justify-end gap-1.5 text-emerald-600 hover:underline"
                        >
                          <FontAwesomeIcon icon={faCheck} className="text-xs" />
                          <span className="text-xs">
                            {st.questions} câu
                            {st.images > 0 && ` · ${st.images} ảnh`}
                            {st.skippedImageQuestions > 0 &&
                              ` · bỏ ${st.skippedImageQuestions} câu có ảnh`}
                          </span>
                          <FontAwesomeIcon
                            icon={faArrowUpRightFromSquare}
                            className="text-[0.625rem]"
                          />
                        </Link>
                      ) : st.state === "skipped" ? (
                        <span className="flex items-center justify-end gap-1.5 text-amber-700 dark:text-amber-400">
                          <FontAwesomeIcon
                            icon={faForwardStep}
                            className="text-xs"
                          />
                          <span className="text-xs">{st.reason}</span>
                        </span>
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
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}
