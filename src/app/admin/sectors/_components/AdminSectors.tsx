"use client";

import {
  faArrowDown,
  faArrowUp,
  faCheck,
  faPenToSquare,
  faPlus,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import { useEffect, useState, type FormEvent } from "react";

import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";

import {
  fieldClass,
  formatNumber,
  PageHeader,
  Panel,
} from "../../_components/ui";

type Sector = {
  id: number;
  slug: string;
  name: string;
  position: number;
  examples_count: number;
};

const errorMessage = (error: unknown, fallback: string) => {
  if (
    !isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(
      error,
    )
  ) {
    return fallback;
  }
  const data = error.response?.data;
  return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
};

const iconBtn =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text/55 transition-colors hover:bg-theme disabled:cursor-not-allowed disabled:opacity-30";

export default function AdminSectors() {
  const { showToast, popupWarning } = useGlobalContext();
  const [sectors, setSectors] = useState<Sector[]>();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    request
      .get<Sector[]>("admin/sectors")
      .then(({ data }) => setSectors(data))
      .catch(() => showToast("Không tải được danh sách ngành"));
  }, [showToast]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await request.post<Sector>("admin/sectors", {
        name: name.trim(),
      });
      setSectors((prev) => [...(prev ?? []), data]);
      setName("");
      showToast(`Đã thêm ngành "${data.name}"`, { type: "success" });
    } catch (error) {
      showToast(errorMessage(error, "Không thêm được ngành"));
    } finally {
      setBusy(false);
    }
  };

  const rename = async () => {
    if (!editing?.name.trim()) return;
    try {
      const { data } = await request.put<Sector>(
        `admin/sectors/${editing.id}`,
        {
          name: editing.name.trim(),
        },
      );
      setSectors((prev) => prev?.map((s) => (s.id === data.id ? data : s)));
      setEditing(null);
      showToast("Đã đổi tên ngành", { type: "success" });
    } catch (error) {
      showToast(errorMessage(error, "Không đổi được tên"));
    }
  };

  const remove = (sector: Sector) => {
    popupWarning({
      message: (
        <span className="text-sm">
          Xóa ngành <b className="text-sm">&quot;{sector.name}&quot;</b>?
        </span>
      ),
      accecptM: "Xóa",
      cancelM: "Hủy",
      accecpt: async () => {
        try {
          await request.delete(`admin/sectors/${sector.id}`);
          setSectors((prev) => prev?.filter((s) => s.id !== sector.id));
          showToast("Đã xóa ngành", { type: "success" });
        } catch (error) {
          showToast(errorMessage(error, "Không xóa được ngành"));
        }
      },
    });
  };

  const move = async (index: number, dir: -1 | 1) => {
    if (!sectors) return;
    const next = [...sectors];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    const before = sectors;
    setSectors(next);
    try {
      const { data } = await request.put<Sector[]>("admin/sectors/order", {
        ids: next.map((s) => s.id),
      });
      setSectors(data);
    } catch {
      setSectors(before);
      showToast("Không đổi được thứ tự");
    }
  };

  return (
    <>
      <PageHeader
        title="Ngành học"
        description="Thêm, đổi tên, sắp xếp thứ tự ngành hiển thị khi lọc và tạo đề. Chỉ xóa được ngành chưa có đề."
      />

      <Panel>
        <form
          onSubmit={create}
          className="flex gap-2 border-b border-solid border-disable px-4 py-3 xsm:px-3"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="Tên ngành mới, vd: Quản trị kinh doanh"
            className={cn(fieldClass, "min-w-0 flex-1")}
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            <span className="text-sm">Thêm</span>
          </button>
        </form>

        {!sectors ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-disable/40"
              />
            ))}
          </div>
        ) : sectors.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-text/55">
            Chưa có ngành nào.
          </p>
        ) : (
          <ul className="divide-y divide-solid divide-disable">
            {sectors.map((s, i) => (
              <li
                key={s.id}
                className="flex items-center gap-3 px-4 py-2.5 xsm:px-3"
              >
                <span className="w-6 text-center text-xs text-text/40 tabular-nums">
                  {i + 1}
                </span>
                <div className="flex shrink-0 flex-col">
                  <button
                    type="button"
                    aria-label={`Đưa ${s.name} lên`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    className="flex h-4 w-6 cursor-pointer items-center justify-center text-text/45 hover:text-primary disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <FontAwesomeIcon
                      icon={faArrowUp}
                      className="text-[0.625rem]"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Đưa ${s.name} xuống`}
                    disabled={i === sectors.length - 1}
                    onClick={() => move(i, 1)}
                    className="flex h-4 w-6 cursor-pointer items-center justify-center text-text/45 hover:text-primary disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <FontAwesomeIcon
                      icon={faArrowDown}
                      className="text-[0.625rem]"
                    />
                  </button>
                </div>

                {editing?.id === s.id ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      rename();
                    }}
                  >
                    <input
                      autoFocus
                      value={editing.name}
                      maxLength={100}
                      onChange={(e) =>
                        setEditing({ id: s.id, name: e.target.value })
                      }
                      onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                      className={cn(fieldClass, "h-9 min-w-0 flex-1")}
                    />
                    <button
                      type="submit"
                      aria-label="Lưu"
                      className={cn(iconBtn, "text-emerald-600")}
                    >
                      <FontAwesomeIcon icon={faCheck} className="text-xs" />
                    </button>
                    <button
                      type="button"
                      aria-label="Hủy"
                      onClick={() => setEditing(null)}
                      className={iconBtn}
                    >
                      <FontAwesomeIcon icon={faXmark} className="text-xs" />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="truncate text-xs text-text/45">/{s.slug}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-theme px-2.5 py-0.5 text-xs text-text/65 tabular-nums">
                      {formatNumber(s.examples_count)} đề
                    </span>
                    <button
                      type="button"
                      aria-label={`Đổi tên ${s.name}`}
                      onClick={() => setEditing({ id: s.id, name: s.name })}
                      className={cn(iconBtn, "hover:text-primary")}
                    >
                      <FontAwesomeIcon
                        icon={faPenToSquare}
                        className="text-xs"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa ${s.name}`}
                      title={
                        s.examples_count > 0
                          ? "Ngành còn đề thi, không xóa được"
                          : "Xóa ngành"
                      }
                      disabled={s.examples_count > 0}
                      onClick={() => remove(s)}
                      className={cn(
                        iconBtn,
                        "hover:bg-rose-500/10 hover:text-rose-500",
                      )}
                    >
                      <FontAwesomeIcon icon={faTrash} className="text-xs" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
