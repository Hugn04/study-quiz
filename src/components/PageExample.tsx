"use client";

import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import Button from "@/components/Button";
import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import Input from "@/components/Input";
import Select from "@/components/Select";
import IMAGES from "@/configs/images";
import request from "@/fetches/request";
import type { ExamListUrl } from "@/services/exam";
import type { Example, Links, Pagegination, Sector } from "@/types/exam";

type Page = {
  prevPageUrl: string | null;
  nextPageUrl: string | null;
  groupPage: Links[];
};

type PageExampleProps = {
  url: ExamListUrl;
  /** Trang đầu đã fetch ở server (SSR). `null` → client tự fetch như bản CSR. */
  initialData?: Pagegination | null;
  initialSectors?: Sector[] | null;
};

type OrderValue = "count_test" | "updated_at";
type SortValue = "desc" | "asc";

type FilterType = {
  search: string;
  sector: string;
  orderBy: OrderValue;
  sort: SortValue;
};

type OrderType = { name: string; value: OrderValue };
type SortType = { name: string; value: SortValue };

const orderList: OrderType[] = [
  { name: "Số lượt thi", value: "count_test" },
  { name: "Ngày tạo", value: "updated_at" },
];

const sortList: SortType[] = [
  { name: "Tăng dần", value: "asc" },
  { name: "Giảm dần", value: "desc" },
];

const toPage = (example: Pagegination): Page => ({
  prevPageUrl: example.prev_page_url,
  nextPageUrl: example.next_page_url,
  // Bỏ link "« Previous" và "Next »" ở 2 đầu.
  groupPage: example.links.slice(1, -1),
});

/** Khóa bộ lọc + trang → biết dữ liệu hiện có ứng với truy vấn nào. */
const queryKey = (filter: object, page: string) =>
  JSON.stringify({ ...filter, page });

const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/** Danh sách đề thi có lọc + phân trang (dùng cho /example, /myexam, /my-favorite). */
export default function PageExample({
  url = "users/me/favorites",
  initialData = null,
  initialSectors = null,
}: PageExampleProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [page, setPage] = useState<Page>(() =>
    initialData
      ? toPage(initialData)
      : { prevPageUrl: null, nextPageUrl: null, groupPage: [] },
  );
  const [sectorList, setSectorList] = useState<Sector[]>(initialSectors ?? []);
  const [listMyExample, setListMyExample] = useState<Example[]>(
    initialData?.data ?? [],
  );
  const [search, setSearch] = useState<FilterType>(() => ({
    search: searchParams.get("search") ?? "",
    sector: searchParams.get("sector") ?? "",
    orderBy: (searchParams.get("orderBy") as OrderValue | null) ?? "count_test",
    sort: (searchParams.get("sort") as SortValue | null) ?? "desc",
  }));
  const [isLoading, setIsLoading] = useState(false);

  const handleChangePage = (example: Pagegination) => {
    window.scrollTo(0, 0);
    setPage(toPage(example));
    setListMyExample(example.data);
  };

  const getExample = async (pageNumber?: string) => {
    setIsLoading(true);
    try {
      const example = await request.get<Pagegination>(url, {
        params: pageNumber ? { ...search, page: pageNumber } : search,
      });
      handleChangePage(example.data);
      setIsLoading(false);
    } catch (error) {
      console.log(error);
      setIsLoading(false);
      toast("Không thể kết nối tới server");
    }
  };

  const currentPage = searchParams.get("page") ?? "1";
  // Truy vấn đã có dữ liệu: lúc đầu là truy vấn server đã render (nếu có SSR).
  const loadedKey = useRef<string | null>(
    initialData ? queryKey(search, currentPage) : null,
  );
  useEffect(() => {
    // Gọi API khi đổi bộ lọc hoặc trang; bỏ qua nếu đã có dữ liệu cho đúng truy vấn đó
    // (dữ liệu SSR, hoặc effect chạy lại 2 lần ở StrictMode).
    const key = queryKey(search, currentPage);
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    getExample(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, currentPage]);

  // useSearchParams của Next là read-only → tự ghi URL.
  const handleChangeNumberPage = (pageUrl: string) => {
    if (!isValidUrl(pageUrl)) return;
    const pageNumber = new URL(pageUrl).searchParams.get("page") ?? "1";
    const merged = new URLSearchParams(searchParams.toString());
    merged.set("page", pageNumber);
    // History API thay vì router.push: chỉ đổi URL (useSearchParams vẫn cập nhật) để
    // client tự fetch trang mới, không render lại cả page ở server.
    window.history.pushState(null, "", `${pathname}?${merged.toString()}`);
  };

  useEffect(() => {
    if (initialSectors) return; // server đã lấy sẵn
    const fetchSector = async () => {
      try {
        const { data: sectors } = await request.get<Sector[]>("/sectors");
        setSectorList(sectors);
      } catch (error) {
        console.log(error);
      }
    };
    fetchSector();
  }, [initialSectors]);

  const defaultOrder = orderList.find((item) => item.value === search.orderBy);

  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-hidden bg-surface shadow-[0_0.625rem_0.625rem_0.25rem_rgba(0,0,0,0.04)]">
      <div className="flex justify-between gap-2 border-b border-solid border-disable px-8 py-4">
        <Input
          title="Tìm kiếm"
          defaultValue={searchParams.get("search") || ""}
          placeholder="Tìm theo tên"
          handleDebounce={(value) => {
            setSearch((prev) => ({ ...prev, search: value }));
          }}
        />
        <Select<Sector>
          searchable
          canClose
          title="Ngành"
          items={sectorList}
          placeholder="Lọc theo ngành"
          filter={(items, query) =>
            items.filter((i) =>
              i.name.toLowerCase().includes(query.toLowerCase()),
            )
          }
          render={(item) => item.name}
          onSelect={(item) => {
            setSearch((prev) => ({
              ...prev,
              sector: item ? item.slug : "",
            }));
          }}
        />

        <div className="flex gap-1 xsm:hidden">
          <Select<OrderType>
            title="Sắp xếp theo"
            defaultValue={defaultOrder}
            items={orderList}
            placeholder="Lọc ngày tạo"
            filter={(items, query) =>
              items.filter((i) =>
                i.name.toLowerCase().includes(query.toLowerCase()),
              )
            }
            render={(item) => item.name}
            onSelect={(item) => {
              setSearch((prev) => ({
                ...prev,
                orderBy: item ? item.value : "count_test",
              }));
            }}
          />
          <Select<SortType>
            defaultValue={{ name: "Giảm dần", value: "desc" }}
            filter={(items) => items}
            items={sortList}
            placeholder="Lọc số lượt thi"
            render={(item) => item.name}
            onSelect={(item) => {
              setSearch((prev) => ({
                ...prev,
                sort: item ? item.value : "desc",
              }));
            }}
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-theme">
        {isLoading ? (
          <div className={EXAM_GRID_CLASS}>
            {Array.from({ length: 6 }, (_, i) => (
              <CardExample key={i} />
            ))}
          </div>
        ) : listMyExample.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6">
            <Image
              className="mb-4 h-auto w-[9.375rem] self-center"
              src={IMAGES.notCard}
              alt=""
              width={300}
              height={300}
            />
            <p className="mb-4 w-3/4 text-center text-xl text-text">
              Nếu không có đề thi nào, vui lòng liên hệ với chúng tôi để được hỗ
              trợ thêm
            </p>
            <Button
              className="h-auto [&>span]:flex [&>span]:items-center"
              variant="primary"
              href="https://messenger.com/t/61560210548651"
              target="_blank"
              rel="noopener noreferrer"
            >
              Liên hệ Messenger:
              <Image
                className="mx-2 h-10 w-10"
                src={IMAGES.imageMess}
                alt="Hỗ trợ"
                width={80}
                height={80}
              />
            </Button>
          </div>
        ) : (
          <div className={EXAM_GRID_CLASS}>
            {listMyExample.map((example, index) => (
              <CardExample
                getExample={() => getExample()}
                // key theo id → đổi trang/bộ lọc thì card mới chạy lại animation xuất hiện.
                key={example.id}
                index={index}
                example={example}
                myExample={url === "users/me/examples"}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex w-full justify-between border-t border-solid border-disable px-8 py-2">
        <Button
          variant="primary"
          disable={!page.prevPageUrl}
          onClick={() => {
            if (page.prevPageUrl) handleChangeNumberPage(page.prevPageUrl);
          }}
        >
          Trang trước
        </Button>
        <div className="flex flex-wrap items-center justify-center xsm:hidden">
          {page.groupPage?.map((item, index) => (
            <Button
              disable={item.active || item.label === "..."}
              variant="primary"
              key={index}
              onClick={() => {
                if (item.url) handleChangeNumberPage(item.url);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button
          variant="primary"
          disable={!page.nextPageUrl}
          onClick={() => {
            if (page.nextPageUrl) handleChangeNumberPage(page.nextPageUrl);
          }}
        >
          Trang tiếp
        </Button>
      </div>
    </div>
  );
}
