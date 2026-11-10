"use client";

import { useEffect, useState } from "react";
import InfiniteScroll from "react-infinite-scroll-component";

interface Post {
  id: number;
  title: string;
}

const fetchPosts = async (page: number): Promise<Post[]> => {
  const res = await fetch(
    `https://jsonplaceholder.typicode.com/posts?_page=${page}&_limit=3`,
  );
  return res.json();
};

/** Playground dev: thử react-infinite-scroll-component với khung cuộn nhỏ. */
export default function InfiniteScrollTest() {
  const [items, setItems] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchData = async () => {
    const data = await fetchPosts(page);
    setItems((prev) => [...prev, ...data]);
    setPage((prev) => prev + 1);
    if (data.length === 0) setHasMore(false);
  };

  // Tải trang đầu khi mount (setter ổn định → không cần dep).
  useEffect(() => {
    let ignore = false;
    fetchPosts(1).then((data) => {
      if (ignore) return;
      setItems(data);
      setPage(2);
      if (data.length === 0) setHasMore(false);
    });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div id="scrollableDiv" className="h-[6.25rem] overflow-auto">
      <InfiniteScroll
        dataLength={items.length}
        next={fetchData}
        hasMore={hasMore}
        loader={<h4>Đang tải...</h4>}
        endMessage={<p className="text-center">Hết dữ liệu</p>}
        scrollableTarget="scrollableDiv"
      >
        {items.map((item) => (
          <div key={item.id}>{item.title}</div>
        ))}
      </InfiniteScroll>
    </div>
  );
}
