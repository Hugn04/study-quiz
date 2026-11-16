"use client";

import { faBan, faLock, faLockOpen } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState } from "react";

import Avatar from "@/components/Avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import useDebounce from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { AdminUser, Paginated } from "@/types/admin";
import SelectField from "@/components/SelectField";
import {
  ASSIGNABLE_ROLES,
  getMessageRole,
  hasAvatarFrame,
  isAdministrator,
  ROLES,
} from "@/utils/roleController";

import UserFilters, {
  EMPTY_FILTERS,
  type UserFacets,
  type UserFilterState,
} from "./UserFilters";
import {
  fieldClass,
  formatDate,
  formatNumber,
  PageHeader,
  Pagination,
  Panel,
  RoleBadge,
} from "../../_components/ui";

const PER_PAGE = 20;

type UsersResponse = Paginated<AdminUser> & { facets: UserFacets };

type StatusPatch = {
  banned?: boolean;
  reason?: string | null;
  can_create_exams?: boolean;
};

/** Công tắc bật / tắt. */
function Switch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        checked ? "bg-emerald-500" : "bg-text/20",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
          checked && "translate-x-4",
        )}
      />
    </button>
  );
}

function RoleCell({
  user,
  saving,
  onChange,
}: {
  user: AdminUser;
  saving: boolean;
  onChange: (user: AdminUser, role: string) => void;
}) {
  if (!user.can_change_role) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <RoleBadge role={user.role} />
        {isAdministrator(user.role) && (
          <FontAwesomeIcon
            icon={faLock}
            className="text-xs text-text/40"
            title="Quyền quản trị viên gắn với tài khoản cố định"
          />
        )}
      </span>
    );
  }
  return (
    <SelectField
      value={user.role}
      disabled={saving}
      onChange={(role) => onChange(user, role)}
      ariaLabel={`Quyền của ${user.name}`}
      size="sm"
      className="w-36"
      triggerClassName={cn(
        user.role === ROLES.manager &&
          "border-violet-500/40 bg-violet-500/8 text-violet-600 dark:text-violet-400",
      )}
      options={ASSIGNABLE_ROLES.map((role) => ({
        value: role,
        label: getMessageRole(role),
        dot: role === ROLES.manager ? "bg-violet-500" : "bg-sky-500",
      }))}
    />
  );
}

/** Hộp nhập lý do khi khóa tài khoản. */
function BanDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={!!user}
      onOpenChange={(open) => {
        if (!open) {
          setReason("");
          onClose();
        }
      }}
    >
      <DialogContent className="w-[28rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
        <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
          <FontAwesomeIcon icon={faBan} className="text-rose-500" />
          Khóa tài khoản {user?.name}?
        </DialogTitle>
        <p className="text-sm text-text/70">
          Người này bị đăng xuất khỏi mọi thiết bị và không đăng nhập lại được
          cho tới khi được mở khóa.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">
            Lý do (hiện cho người bị khóa)
          </span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={255}
            rows={3}
            placeholder="Vd: Đăng đề thi sai nội dung nhiều lần"
            className={cn(fieldClass, "h-auto resize-none py-2")}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setReason("");
              onClose();
            }}
            className="h-10 cursor-pointer rounded-xl bg-theme text-sm font-semibold hover:brightness-95"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
            }}
            className="h-10 cursor-pointer rounded-xl bg-rose-500 text-sm font-semibold text-white hover:brightness-95"
          >
            Khóa tài khoản
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Người dùng (administrator + manager):
 *  - khóa / mở khóa, cho / chặn tạo đề — manager chỉ với người dùng thường;
 *  - đổi role — chỉ administrator.
 * API tự kiểm tra quyền; `can_moderate` / `can_change_role` chỉ để ẩn / hiện nút.
 */
export default function AdminUsers() {
  const { user: me } = useAuth();
  const { popupWarning, showToast } = useGlobalContext();
  // ?online=1 (từ khối "Đang online" ở Tổng quan). Trang chỉ render phía client.
  const [filters, setFilters] = useState<UserFilterState>(() => {
    const params =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search);
    return params?.get("online") === "1" || params?.get("activity") === "online"
      ? { ...EMPTY_FILTERS, online: "1" }
      : EMPTY_FILTERS;
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
  const debouncedSearch = useDebounce(filters.search.trim(), 400);
  const administrator = isAdministrator(me?.role);

  useEffect(() => {
    let cancelled = false;
    request
      .get<UsersResponse>("admin/users", {
        params: {
          search: debouncedSearch || undefined,
          role: filters.role || undefined,
          status: filters.status || undefined,
          activity: filters.activity || undefined,
          online: filters.online ? 1 : undefined,
          joined: filters.joined || undefined,
          sort: filters.sort,
          page,
          per_page: PER_PAGE,
        },
      })
      .then(({ data }) => {
        if (!cancelled) setData(data);
      })
      .catch(() => {
        if (!cancelled) showToast("Không tải được danh sách người dùng");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    filters.role,
    filters.status,
    filters.activity,
    filters.online,
    filters.joined,
    filters.sort,
    page,
    showToast,
  ]);

  /** Đổi bộ lọc → về trang 1 (tìm kiếm có debounce nên chờ kết quả mới). */
  const updateFilters = (patch: Partial<UserFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
    setLoading(true);
  };

  const patchRow = (uuid: string, patch: Partial<AdminUser>) =>
    setData((prev) =>
      prev
        ? {
            ...prev,
            data: prev.data.map((u) =>
              u.uuid === uuid ? { ...u, ...patch } : u,
            ),
          }
        : prev,
    );

  const updateStatus = async (
    target: AdminUser,
    body: StatusPatch,
    success: string,
  ) => {
    setSavingId(target.uuid);
    try {
      const { data: res } = await request.patch<Partial<AdminUser>>(
        `admin/users/${target.uuid}/status`,
        body,
      );
      patchRow(target.uuid, res);
      showToast(success, { type: "success" });
    } catch {
      showToast("Thao tác thất bại");
    } finally {
      setSavingId(null);
    }
  };

  const applyRole = async (target: AdminUser, next: string) => {
    setSavingId(target.uuid);
    try {
      const { data: res } = await request.patch<{ uuid: string; role: string }>(
        `admin/users/${target.uuid}/role`,
        { role: next },
      );
      patchRow(res.uuid, { role: res.role });
      showToast(
        `Đã đổi quyền của ${target.name} thành ${getMessageRole(res.role)}`,
        { type: "success" },
      );
    } catch {
      showToast("Đổi quyền thất bại");
    } finally {
      setSavingId(null);
    }
  };

  const handleRoleChange = (target: AdminUser, next: string) => {
    if (next === target.role) return;
    popupWarning({
      message: (
        <span className="text-sm">
          Đổi quyền của <b className="text-sm">{target.name}</b> từ{" "}
          <b className="text-sm">{getMessageRole(target.role)}</b> thành{" "}
          <b className="text-sm">{getMessageRole(next)}</b>?
          {next === ROLES.manager && (
            <span className="mt-2 block text-sm text-text/70">
              Quản lý có thể sửa / xóa mọi đề thi, khóa và chặn tạo đề người
              dùng thường.
            </span>
          )}
        </span>
      ),
      accecptM: "Đổi quyền",
      cancelM: "Hủy",
      accecpt: () => applyRole(target, next),
    });
  };

  const handleUnban = (target: AdminUser) => {
    popupWarning({
      message: (
        <span className="text-sm">
          Mở khóa tài khoản <b className="text-sm">{target.name}</b>?
        </span>
      ),
      accecptM: "Mở khóa",
      cancelM: "Hủy",
      accecpt: () =>
        updateStatus(target, { banned: false }, `Đã mở khóa ${target.name}`),
    });
  };

  const users = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Người dùng"
        description={
          administrator
            ? "Cấp quyền Quản lý, khóa tài khoản hoặc chặn tạo đề thi. Thay đổi có hiệu lực ngay."
            : "Khóa tài khoản hoặc chặn tạo đề thi của người dùng thường. Thay đổi có hiệu lực ngay."
        }
      />

      <Panel>
        <UserFilters
          filters={filters}
          facets={data?.facets}
          total={data?.total}
          onChange={updateFilters}
        />

        {/* Tiêu đề cột (desktop) */}
        <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,0.9fr)_7rem_minmax(0,0.8fr)_auto] gap-4 border-b border-solid border-disable px-5 py-2.5 text-xs text-text/50 xsm:hidden">
          <span className="text-xs">Người dùng</span>
          <span className="text-xs">Hoạt động</span>
          <span className="text-xs">Được tạo đề</span>
          <span className="text-xs">Quyền</span>
          <span className="w-[7.5rem] text-right text-xs">Tài khoản</span>
        </div>

        <ul className={cn("flex flex-col", loading && "opacity-60")}>
          {users.map((u) => {
            const saving = savingId === u.uuid;
            return (
              <li
                key={u.uuid}
                className={cn(
                  "grid grid-cols-[minmax(0,1.7fr)_minmax(0,0.9fr)_7rem_minmax(0,0.8fr)_auto] items-center gap-4 border-b border-solid border-disable px-5 py-3 last:border-b-0 hover:bg-theme/40",
                  "xsm:grid-cols-[minmax(0,1fr)_auto] xsm:gap-x-2.5 xsm:gap-y-2 xsm:px-3",
                  u.banned && "bg-rose-500/4",
                )}
              >
                <Link
                  href={ROUTES.profile(u.uuid)}
                  className="flex min-w-0 items-center gap-3"
                >
                  <span className="relative shrink-0">
                    <Avatar
                      url={u.avatar ?? ""}
                      size={38}
                      framed={hasAvatarFrame(u.role)}
                    />
                    {u.online && (
                      <span
                        title="Đang online"
                        className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-solid border-surface bg-emerald-500"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold hover:text-primary">
                        {u.name}
                      </span>
                      {u.uuid === me?.uuid && (
                        <span className="shrink-0 text-xs text-text/50">
                          (bạn)
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-text/55">
                      {u.email}
                    </span>
                    {(u.banned || !u.can_create_exams) && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {u.banned && (
                          <span
                            className="rounded-full bg-rose-500/12 px-2 py-0.5 text-xs font-semibold text-rose-600"
                            title={u.ban_reason ?? undefined}
                          >
                            Đã khóa
                            {u.ban_reason ? ` · ${u.ban_reason}` : ""}
                          </span>
                        )}
                        {!u.can_create_exams && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-600">
                            Chặn tạo đề
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </Link>

                <span className="text-xs text-text/60 xsm:hidden">
                  {formatNumber(u.examples_count)} đề ·{" "}
                  {formatNumber(u.attempts_count)} lượt thi
                  <span className="block text-xs text-text/45">
                    Tham gia {formatDate(u.created_at)}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      u.online
                        ? "font-semibold text-emerald-600"
                        : "text-text/45",
                    )}
                  >
                    {u.online
                      ? "Đang online"
                      : u.last_seen_at
                        ? `Hoạt động ${formatDate(u.last_seen_at)}`
                        : "Chưa ghi nhận hoạt động"}
                  </span>
                </span>

                <span className="xsm:order-3 xsm:flex xsm:items-center xsm:gap-2">
                  <span className="hidden text-xs text-text/60 xsm:inline">
                    Tạo đề
                  </span>
                  <Switch
                    checked={u.can_create_exams}
                    disabled={!u.can_moderate || saving}
                    label={
                      u.can_create_exams
                        ? `Chặn ${u.name} tạo đề`
                        : `Cho ${u.name} tạo đề`
                    }
                    onChange={(allow) =>
                      updateStatus(
                        u,
                        { can_create_exams: allow },
                        allow
                          ? `Đã cho ${u.name} tạo đề thi`
                          : `Đã chặn ${u.name} tạo đề thi`,
                      )
                    }
                  />
                </span>

                <span className="xsm:order-4 xsm:justify-self-end">
                  <RoleCell
                    user={u}
                    saving={saving}
                    onChange={handleRoleChange}
                  />
                </span>

                <span className="flex w-[7.5rem] justify-end xsm:order-2 xsm:w-auto">
                  {u.can_moderate &&
                    (u.banned ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleUnban(u)}
                        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-solid border-emerald-500/40 px-3 text-sm font-semibold text-emerald-600 hover:bg-emerald-500/10 disabled:opacity-40"
                      >
                        <FontAwesomeIcon
                          icon={faLockOpen}
                          className="text-xs"
                        />
                        <span className="text-sm">Mở khóa</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setBanTarget(u)}
                        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-solid border-disable px-3 text-sm font-semibold text-text/70 hover:border-rose-500/40 hover:bg-rose-500/8 hover:text-rose-600 disabled:opacity-40"
                      >
                        <FontAwesomeIcon icon={faBan} className="text-xs" />
                        <span className="text-sm">Khóa</span>
                      </button>
                    ))}
                </span>
              </li>
            );
          })}
        </ul>

        {!loading && users.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-text/50">
            Không có người dùng nào khớp bộ lọc.
          </p>
        )}
        {loading && !data && (
          <div className="flex flex-col gap-2 p-5">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-disable/40"
              />
            ))}
          </div>
        )}

        {data && (
          <div className="border-t border-solid border-disable">
            <Pagination
              page={data.current_page}
              lastPage={data.last_page}
              total={data.total}
              onChange={(p) => {
                setLoading(true);
                setPage(p);
              }}
            />
          </div>
        )}
      </Panel>

      <BanDialog
        user={banTarget}
        onClose={() => setBanTarget(null)}
        onConfirm={(reason) => {
          const target = banTarget;
          setBanTarget(null);
          if (target) {
            updateStatus(
              target,
              { banned: true, reason: reason || null },
              `Đã khóa tài khoản ${target.name}`,
            );
          }
        }}
      />
    </>
  );
}
