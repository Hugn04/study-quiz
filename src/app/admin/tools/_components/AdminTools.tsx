"use client";

import {
  faBroom,
  faFileArrowDown,
  faImage,
  faMagnifyingGlass,
  faSpinner,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";

import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import useDebounce from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { Example } from "@/types/exam";
import type { Paginated } from "@/types/admin";
import { isAdministrator } from "@/utils/roleController";

import {
  fieldClass,
  formatNumber,
  PageHeader,
  Panel,
} from "../../_components/ui";

type ScanResult = {
  checked: number;
  broken: number;
  items: { column: string; count: number; url: string; reason: string }[];
};

const COLUMN_LABELS: Record<string, string> = {
  "examples.image": "Ảnh bìa đề",
  "users.avatar": "Avatar",
  "users.banner": "Ảnh bìa người dùng",
  "question_media.url": "Ảnh câu hỏi",
};

const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";
const outlineBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-solid border-disable px-4 text-sm font-semibold hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

/** Tải file từ API (cookie đăng nhập đi kèm) rồi lưu bằng thẻ <a download>. */
async function download(path: string, fallbackName: string) {
  const res = await request.get<Blob>(path, { responseType: "blob" });
  const disposition = String(res.headers["content-disposition"] ?? "");
  const name =
    /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ??
    fallbackName;
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = decodeURIComponent(name);
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function ImageTool() {
  const { showToast, popupWarning } = useGlobalContext();
  const [scanning, setScanning] = useState(false);
  const [pruning, setPruning] = useState(false);
  const [result, setResult] = useState<ScanResult>();

  const scan = async () => {
    setScanning(true);
    try {
      const { data } = await request.post<ScanResult>(
        "admin/tools/images/scan",
        null,
        {
          timeout: 300_000,
        },
      );
      setResult(data);
    } catch {
      showToast("Quét ảnh thất bại");
    } finally {
      setScanning(false);
    }
  };

  const prune = () => {
    if (!result?.items.length) return;
    const urls = [...new Set(result.items.map((i) => i.url))];
    popupWarning({
      message: (
        <span className="text-sm">
          Xóa {urls.length} link ảnh hỏng? Các chỗ đang dùng sẽ hiện ảnh mặc
          định (ảnh câu hỏi bị gỡ khỏi câu).
        </span>
      ),
      accecptM: "Xóa link hỏng",
      cancelM: "Hủy",
      accecpt: async () => {
        setPruning(true);
        try {
          const { data } = await request.post<{ urls: number; rows: number }>(
            "admin/tools/images/prune",
            { urls },
            { timeout: 300_000 },
          );
          showToast(`Đã dọn ${data.urls} link ở ${data.rows} chỗ`, {
            type: "success",
          });
          setResult(undefined);
        } catch {
          showToast("Dọn ảnh thất bại");
        } finally {
          setPruning(false);
        }
      },
    });
  };

  return (
    <Panel title="Dọn ảnh hỏng">
      <div className="space-y-4 p-5 xsm:p-4">
        <p className="text-sm text-text/65">
          Kiểm tra mọi ảnh bìa đề, avatar, ảnh bìa người dùng và ảnh câu hỏi.
          Link không tải được sẽ được gỡ để giao diện dùng ảnh mặc định.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={scan}
            disabled={scanning || pruning}
            className={outlineBtn}
          >
            <FontAwesomeIcon
              icon={scanning ? faSpinner : faMagnifyingGlass}
              className={cn("text-xs", scanning && "animate-spin")}
            />
            <span className="text-sm">
              {scanning ? "Đang kiểm tra..." : "Quét ảnh"}
            </span>
          </button>
          {!!result?.items.length && (
            <button
              type="button"
              onClick={prune}
              disabled={pruning}
              className={cn(primaryBtn, "bg-rose-600")}
            >
              <FontAwesomeIcon
                icon={pruning ? faSpinner : faBroom}
                className={cn("text-xs", pruning && "animate-spin")}
              />
              <span className="text-sm">Xóa link hỏng</span>
            </button>
          )}
        </div>

        {result && (
          <div className="rounded-xl border border-solid border-disable">
            <p className="border-b border-solid border-disable px-4 py-2.5 text-sm">
              Đã kiểm tra{" "}
              <b className="text-sm">{formatNumber(result.checked)}</b> link ·{" "}
              <b
                className={cn(
                  "text-sm",
                  result.broken ? "text-rose-600" : "text-emerald-600",
                )}
              >
                {result.broken
                  ? `${formatNumber(result.broken)} link hỏng`
                  : "không có ảnh hỏng"}
              </b>
            </p>
            {result.items.length > 0 && (
              <ul className="max-h-80 divide-y divide-solid divide-disable overflow-y-auto">
                {result.items.map((item) => (
                  <li
                    key={item.column + item.url}
                    className="flex items-center gap-3 px-4 py-2"
                  >
                    <FontAwesomeIcon
                      icon={faImage}
                      className="text-xs text-text/40"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs" title={item.url}>
                        {item.url}
                      </p>
                      <p className="text-[0.6875rem] text-text/50">
                        {COLUMN_LABELS[item.column] ?? item.column} ·{" "}
                        {item.count} chỗ · {item.reason}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}

function ExportTool({ administrator }: { administrator: boolean }) {
  const { showToast } = useGlobalContext();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);
  const [options, setOptions] = useState<Example[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    request
      .get<Paginated<Example>>("admin/examples", {
        params: {
          search: debounced.trim() || undefined,
          per_page: 8,
          orderBy: "count_test",
          sort: "desc",
        },
      })
      .then(({ data }) => !cancelled && setOptions(data.data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const run = async (key: string, path: string, name: string) => {
    setBusy(key);
    try {
      await download(path, name);
    } catch {
      showToast("Xuất file thất bại");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel title="Xuất dữ liệu (CSV)">
      <div className="space-y-5 p-5 xsm:p-4">
        <p className="text-sm text-text/65">
          File CSV mở được bằng Excel / Google Sheets (đã có BOM, hiển thị đúng
          tiếng Việt).
        </p>

        {administrator && (
          <div className="flex items-center justify-between gap-4 rounded-xl bg-theme px-4 py-3 xsm:flex-col xsm:items-stretch">
            <div className="flex items-center gap-3">
              <FontAwesomeIcon icon={faUsers} className="text-sky-500" />
              <div>
                <p className="text-sm font-semibold">Danh sách người dùng</p>
                <p className="text-xs text-text/55">
                  Tên, email, vai trò, số đề, số lượt thi
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                run("users", "admin/tools/export/users", "nguoi-dung.csv")
              }
              className={outlineBtn}
            >
              <FontAwesomeIcon
                icon={busy === "users" ? faSpinner : faFileArrowDown}
                className={cn("text-xs", busy === "users" && "animate-spin")}
              />
              <span className="text-sm">Tải CSV</span>
            </button>
          </div>
        )}

        <div>
          <p className="text-sm font-semibold">Lượt thi của một đề</p>
          <p className="mb-2 text-xs text-text/55">
            Người thi, điểm, số câu đúng / sai, thời gian làm
          </p>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm đề thi..."
            className={cn(fieldClass, "w-full")}
          />
          <ul className="mt-2 divide-y divide-solid divide-disable rounded-xl border border-solid border-disable">
            {options.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-text/50">
                Không có đề phù hợp.
              </li>
            )}
            {options.map((ex) => (
              <li key={ex.slug} className="flex items-center gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{ex.name}</p>
                  <p className="text-xs text-text/50">
                    {formatNumber(ex.count_test)} lượt thi
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    run(
                      ex.slug,
                      `admin/tools/export/examples/${ex.slug}/attempts`,
                      `luot-thi-${ex.slug}.csv`,
                    )
                  }
                  className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  <FontAwesomeIcon
                    icon={busy === ex.slug ? faSpinner : faFileArrowDown}
                    className={cn(
                      "text-xs",
                      busy === ex.slug && "animate-spin",
                    )}
                  />
                  <span className="text-xs">CSV</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

export default function AdminTools() {
  const { user } = useAuth();
  const administrator = isAdministrator(user?.role);
  return (
    <>
      <PageHeader title="Công cụ" description="Dọn dữ liệu và xuất báo cáo." />
      <div
        className={cn(
          "grid gap-5",
          administrator && "grid-cols-2 xsm:grid-cols-1",
        )}
      >
        {administrator && <ImageTool />}
        <ExportTool administrator={administrator} />
      </div>
    </>
  );
}
