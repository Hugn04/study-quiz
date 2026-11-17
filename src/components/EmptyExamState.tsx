import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCircleCheck,
  faFolderOpen,
  faHeart,
} from "@fortawesome/free-regular-svg-icons";
import {
  faMagnifyingGlass,
  faPlus,
  faCompass,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";

import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";
import type { ExamListUrl } from "@/services/exam";

const MESSENGER_URL = "https://messenger.com/t/61560210548651";

type Action = {
  label: string;
  href: string;
  icon: IconDefinition;
  /** Ẩn trên mobile (tạo / sửa đề chỉ hỗ trợ trên máy tính). */
  desktopOnly?: boolean;
};

type Content = {
  icon: IconDefinition;
  title: string;
  description: string;
  /** Câu thêm chỉ hiện trên mobile. */
  mobileNote?: string;
  primary?: Action;
  secondary?: Action;
};

const CREATE: Action = {
  label: "Tạo đề thi",
  href: ROUTES.createExam,
  icon: faPlus,
  desktopOnly: true,
};
const EXPLORE: Action = {
  label: "Khám phá đề thi",
  href: ROUTES.exams,
  icon: faCompass,
};

const getContent = (url: ExamListUrl, filtered: boolean): Content => {
  if (filtered) {
    return {
      icon: faMagnifyingGlass,
      title: "Không tìm thấy đề thi phù hợp",
      description:
        "Thử tìm bằng từ khoá khác, kiểm tra lại chính tả hoặc bỏ bớt bộ lọc ngành.",
    };
  }
  if (url === "users/me/examples") {
    return {
      icon: faFolderOpen,
      title: "Bạn chưa tạo đề thi nào",
      description:
        "Dán nội dung đề hoặc nhập từ file Word — chỉ mất vài phút là có đề để ôn tập và chia sẻ cho bạn bè.",
      mobileNote: "Hãy mở trang này trên máy tính để tạo đề.",
      primary: CREATE,
      secondary: EXPLORE,
    };
  }
  if (url === "users/me/done-examples") {
    return {
      icon: faCircleCheck,
      title: "Bạn chưa làm đề thi nào",
      description:
        "Chọn một đề trong kho và bắt đầu làm bài — các đề đã làm sẽ hiện ở đây kèm điểm cao nhất của bạn.",
      primary: EXPLORE,
    };
  }
  if (url === "users/me/favorites") {
    return {
      icon: faHeart,
      title: "Chưa có đề thi yêu thích",
      description:
        "Bấm biểu tượng trái tim trên đề thi để lưu lại, lần sau vào đây ôn tập cho nhanh.",
      primary: EXPLORE,
    };
  }
  return {
    icon: faFolderOpen,
    title: "Chưa có đề thi nào",
    description:
      "Kho đề đang được cập nhật. Bạn có thể tự tạo đề đầu tiên hoặc nhắn cho chúng tôi môn bạn cần.",
    mobileNote: "Tạo đề được hỗ trợ trên máy tính.",
    primary: CREATE,
  };
};

/** Trạng thái rỗng của danh sách đề — nội dung đổi theo trang và theo bộ lọc. */
export default function EmptyExamState({
  url,
  filtered = false,
}: {
  url: ExamListUrl;
  /** Đang tìm kiếm / lọc ngành mà không có kết quả. */
  filtered?: boolean;
}) {
  const content = getContent(url, filtered);

  return (
    <div className="flex h-full min-h-[24rem] items-center justify-center p-6 xsm:px-4">
      <div className="flex max-w-[28rem] flex-col items-center text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
        {/* Biểu tượng trong các vòng tròn mờ */}
        <div className="relative mb-6 flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-primary/5" />
          <span className="absolute inset-3 rounded-full bg-primary/10" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-primary shadow-[0_8px_20px_-6px_rgba(0,0,0,0.15)]">
            <FontAwesomeIcon className="text-xl" icon={content.icon} />
          </span>
        </div>

        <h2 className="text-lg font-semibold">{content.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-text/60">
          {content.description}
          {content.mobileNote && (
            <span className="hidden text-sm xsm:inline">
              {" "}
              {content.mobileNote}
            </span>
          )}
        </p>

        {(content.primary || content.secondary) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {[content.primary, content.secondary]
              .filter((a): a is Action => !!a)
              .map((action, i) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-lg px-4 transition-[filter,background-color] xsm:h-11",
                    action.desktopOnly && "xsm:hidden",
                    i === 0
                      ? "bg-primary text-white hover:brightness-95"
                      : "border border-solid border-disable bg-surface text-text hover:bg-theme",
                  )}
                >
                  <FontAwesomeIcon className="text-xs" icon={action.icon} />
                  <span className="text-sm font-semibold">{action.label}</span>
                </Link>
              ))}
          </div>
        )}

        <a
          href={MESSENGER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex items-center gap-2 rounded-full px-3 py-1.5 text-text/60 transition-colors hover:bg-surface hover:text-text xsm:py-2"
        >
          <Image
            className="h-5 w-5 shrink-0"
            src={IMAGES.imageMess}
            alt=""
            width={40}
            height={40}
          />
          <span className="text-xs xsm:text-sm">
            Cần hỗ trợ hoặc muốn thêm đề?{" "}
            <span className="text-xs font-semibold text-[#0a7cff] xsm:text-sm">
              Nhắn tin qua Messenger
            </span>
          </span>
        </a>
      </div>
    </div>
  );
}
