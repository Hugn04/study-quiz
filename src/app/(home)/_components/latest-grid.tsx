"use client";

import { useEffect, useState } from "react";

import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { Example, Pagegination } from "@/types/exam";

/**
 * Lưới card đề mới. `items` đến từ HTML (SSR, cache chung cho mọi người nên không có
 * trạng thái thích / yêu thích của từng người) → đã đăng nhập thì tải lại ở client để
 * cập nhật các trạng thái đó.
 */
export default function LatestGrid({ items }: { items: Example[] }) {
  const { user } = useAuth();
  const loggedIn = !!user;
  const [list, setList] = useState(items);

  useEffect(() => {
    if (!loggedIn) return;
    request
      .get<Pagegination>("examples", {
        params: { orderBy: "created_at", sort: "desc", per_page: items.length },
      })
      .then(({ data }) => {
        if (data?.data?.length) setList(data.data);
      })
      .catch(() => {});
  }, [loggedIn, items.length]);

  return (
    <div
      className={cn(
        EXAM_GRID_CLASS,
        "grid-cols-4 p-0 tablet:grid-cols-3 xsm:grid-cols-1 xsm:p-0",
      )}
    >
      {list.map((example, index) => (
        <CardExample key={example.slug} example={example} index={index} />
      ))}
    </div>
  );
}
