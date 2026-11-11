# Port HugnQuiz từ Vite (React Router + SCSS) sang base Next 16 (Tailwind v4)

Source cũ: `D:\Hoc\React\hugnquiz\src` (chỉ đọc). Đọc kèm `docs/conventions.md` + `docs/performance-rules.md`.

## 1. Đơn vị: hệ 1rem = 1vw của base

Thiết kế cũ viết bằng **px** (và `rem` với `html { font-size: 62.5% }` → 1rem cũ = 10px).
Base đặt `html { font-size: 1vw }` (desktop) / `4.2667vw` (mobile < 640px), tương ứng thiết kế
rộng 1600px / 375px → **1rem mới = 16px thiết kế**.

Quy đổi:

| Cũ                        | Mới                                               |
| ------------------------- | ------------------------------------------------- |
| `Npx`                     | `N/16 rem` → dùng thang Tailwind nếu N chia hết 4 |
| `Mrem` (rem cũ, = M×10px) | `M×10/16 rem`                                     |
| `1px` border              | giữ `border` (1px) — không quy đổi                |
| `%`, `vw`, `vh`           | giữ nguyên                                        |

Ví dụ: `16px` → `p-4`, `20px` → `p-5`, `70px` → `h-[4.375rem]`, `font-size: 2.8rem` (28px) →
`text-[1.75rem]`, `14px` → `text-sm` (0.875rem), `12px` → `text-xs`, `18px` → `text-lg`,
`20px` → `text-xl`, `24px` → `text-2xl`. **Không** viết `[Npx]` trừ 1–3px (border/outline).

`* { font-size: 1rem }` vẫn giữ như bản cũ (trong `@layer base`) → font-size **không kế thừa**:
đặt `text-*` thẳng lên phần tử chứa chữ; selector SCSS kiểu `.x * { font-size }` →
`[&_*]:text-[...]`.

## 2. Breakpoint

`@media (max-width: 600px)` cũ → variant **`xsm:`** (max-width 639.98px).
Không có `md:`. Có `sm:` (≥640), `lg:` (≥1025), `xlg:` (≤1024), `tablet:` (640–1024).

## 3. Màu / theme

Token (khai báo trong `src/app/globals.css`, tự đổi khi `<html class="dark">`):

| SCSS cũ                     | Tailwind                                         |
| --------------------------- | ------------------------------------------------ |
| `var(--primary)`            | `text-primary` / `bg-primary` / `border-primary` |
| `var(--text-color)`         | `text-text` / `bg-text`                          |
| `var(--background-color)`   | `bg-surface` / `text-surface`                    |
| `var(--theme-color)`        | `bg-theme`                                       |
| `var(--color-disable)`      | `border-disable` / `bg-disable`                  |
| `var(--box-shadow)`         | `shadow-app`                                     |
| màu cứng (`#f5dfad`, `red`) | `bg-[#f5dfad]`, `text-[red]`                     |

Dark mode cũ dùng `body.theme-dark` → giờ là class `dark` trên `<html>` (variant `dark:`).

## 4. Thay thế thư viện / API

| Cũ                                             | Mới                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `classnames/bind` + `styles` module            | Tailwind trong JSX, gộp bằng `cn()` (`@/lib/utils`)                                        |
| `useNavigate()`                                | `useRouter()` từ `next/navigation` (`push`, `replace`, `back`)                             |
| `<Link to>` / `<Navigate to>`                  | `next/link` `href` / `router.replace()` trong `useEffect`                                  |
| `useParams()`                                  | `useParams()` của `next/navigation` (param = tên thư mục `[x]`)                            |
| `useSearchParams()` (trả `[params, set]`)      | `useSearchParams()` (read-only) + `router.push(\`?${qs}\`)`                                |
| `useLocation().pathname`                       | `usePathname()`                                                                            |
| `navigate(path, { state })` / `location.state` | `setNavState(path, state); router.push(path)` / `useNavState<T>()` (`@/hooks/useNavState`) |
| `import.meta.env.VITE_*`                       | `ENV.*` (`@/configs/env`): `APP_NAME`, `API_URL`, `DOMAIN`, `GOOGLE_CLIENT_ID`             |
| `../../config` `routes`                        | `ROUTES` (`@/configs/routes`) — cùng tên hàm                                               |
| `../../assets/images`                          | `IMAGES` (`@/configs/images`) → đường dẫn `/images/*`                                      |
| `utils/request`                                | `@/fetches/request` (chat realtime đã bỏ)                                                  |
| `helpers/*`                                    | `@/utils/*` (cùng tên file, default export)                                                |
| `reactjs-popup`                                | `Dialog` của `@/components/ui/dialog` (shadcn/radix)                                       |
| `@tippyjs/react` (tooltip)                     | `Tooltip` của `@/components/ui/tooltip`                                                    |
| `@tippyjs/react/headless` (menu)               | `Popover` của `@/components/ui/popover`                                                    |
| `getObjStyleClassName`                         | bỏ — style popup viết thẳng bằng class                                                     |
| `<img>`                                        | `next/image`; ảnh từ API / data URL → thêm `unoptimized`                                   |
| `forwardRef`, `memo`, `useCallback`, `useMemo` | React 19 nhận `ref` như prop; React Compiler tự memo → bỏ                                  |
| `mammoth`, thư viện nặng                       | `await import("mammoth")` trong handler                                                    |

Hooks dùng chung: `useAuth`, `useGlobalContext` (`showToast`, `toastPromise`, `popupWarning`),
`useLocalStorage` (an toàn SSR), `useDebounce`, `useBreakPoint`, `useNavState`.
Redux: `useAppDispatch`, `useAppSelector` từ `@/redux/hooks`; slices ở `@/redux/slices/*`.

Component dùng chung (đã port, API giữ như cũ): `Button`, `Avatar` (prop `className` thay
`classNames`), `Input`, `Select`, `Loading`, `Time`, `OTPInput`, `DropImage` trong `@/components/`.

## 5. Cấu trúc route

```
app/
  (home)/            HomeLayout          /            (private)/profile/[email]
  (account)/         AccountLayout       /login /register /verify-email  (private)/change-password
  (main)/            DefaultLayout       /example     (private)/myexam /my-favorite
  (main-mini)/       DefaultLayout mini + đăng nhập
                                         /exam/[subject] /preview/[subject]
                                         /myexam/[subject]/edit /myexam/create-example
  test/              không layout        /test
```

`(private)` = group có `layout.tsx` bọc `ProtectedRoute`.

Mỗi route: `page.tsx` là **Server Component** mỏng (export `metadata` + render 1 client
component) — `'use client'` nằm ở `_components/*`. Client component đọc `useSearchParams` /
`useParams` → bọc `<Suspense fallback={...}>` trong `page.tsx`.

## 6. SSR / dữ liệu phía server

Backend xác thực bằng cookie `token` (middleware `CheckToken` → Bearer), set cho domain
`SESSION_DOMAIN` (`.localhost` ở dev). Trình duyệt gửi cookie này tới cả server Next →
`serverGet()` (`@/fetches/serverRequest`) forward header Cookie để gọi API như chính user.

| Trang                                 | Cách render                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| `/example`, `/myexam`, `/my-favorite` | SSR trang đầu (`ExamList` → `PageExample initialData`), lọc/phân trang ở client |
| `/preview/[subject]`                  | SSR (`getExamPreview`) + `generateMetadata` = tên đề                            |
| `/profile/[email]`                    | SSR (`getProfile`) + `generateMetadata` = tên user                              |
| `/exam/[subject]`, tạo/sửa đề, auth   | CSR (tương tác nặng: timer, form, Redux)                                        |
| `/`                                   | Static                                                                          |

- `serverGet` trả `null` khi lỗi/401 → client component tự fetch như bản CSR (an toàn khi
  cookie không chia sẻ được sang domain Next — vd prod chưa đặt `SESSION_DOMAIN=.hugn.io.vn`).
- Route cần đăng nhập: `ServerProtectedRoute` (layout `(private)`) có cookie `token` → render
  nội dung ngay từ server; client vẫn kiểm tra `auth` và chuyển `/login` khi hết phiên.
- Muốn SSR chạy ở prod: backend đặt `SESSION_DOMAIN=.hugn.io.vn` để cookie `token` gửi được tới
  `quiz.hugn.io.vn`.

## 7. Slug thay cho id

URL và API dùng `slug` (cột duy nhất trong DB, sinh tự động khi tạo — trait `HasSlug` ở backend):

| Tài nguyên | URL frontend                                             | API                                           |
| ---------- | -------------------------------------------------------- | --------------------------------------------- |
| Đề thi     | `/preview/<slug>`, `/exam/<slug>`, `/myexam/<slug>/edit` | `/examples/<slug>`, `/examples/<slug>/scores` |
| Người dùng | `/profile/@<slug>` (`@this` = tôi)                       | `/users/<slug>`, `/users/me`                  |
| Ngành      | `?sector=<slug>`                                         | body `sector: <slug>` khi tạo/sửa đề          |

Slug đề lấy từ tên (giữ nguyên khi đổi tên để link cũ không chết), slug user lấy từ phần trước `@` của email. Khóa ngoại trong DB vẫn là id.

## 8. Đăng nhập bằng JWT

Backend dùng `php-open-source-saver/jwt-auth` (guard `api`), thay cho Sanctum.

- Đăng nhập / Google / refresh trả JWT trong cookie HttpOnly `token` (sống bằng hạn refresh, 14 ngày); middleware `CheckToken` đổi cookie thành header `Bearer`. JS không đọc token.
- Access token hết hạn sau `JWT_TTL` (60 phút). `src/fetches/request.ts` gặp 401 thì tự gọi `POST auth/refresh` (gộp các request đồng thời) rồi gửi lại request.
- Đăng xuất / refresh đưa token cũ vào blacklist (cache). Đổi hoặc đặt lại mật khẩu tăng `users.token_version` → mọi JWT cũ (claim `ver`) trên mọi thiết bị bị từ chối.
- SSR (`serverGet`) gặp token hết hạn sẽ nhận 401 → client tự refresh và fetch lại.

## 9. Dạng câu hỏi

Backend: `app/QuestionTypes/*` (mỗi dạng 1 class: `validate()`, `normalize()`, đăng ký ở `QuestionTypes::all()`). Frontend: `src/utils/questionTypes.ts` (đọc/ghi văn bản, kiểm tra lỗi, chấm điểm, xáo trộn).

| `type`                     | Lưu trong `answers`                        | Thẻ văn bản                      |
| -------------------------- | ------------------------------------------ | -------------------------------- |
| `single_choice` (mặc định) | lựa chọn, `is_correct`                     | (không cần)                      |
| `multiple_choice`          | lựa chọn, nhiều `is_correct`               | `[multiple]`                     |
| `true_false`               | 2 lựa chọn Đúng / Sai                      | `[true-false]`                   |
| `fill_blank`               | mỗi `option` là 1 đáp án chấp nhận         | `[fill]` (+ `case-sensitive`)    |
| `ordering`                 | các mục theo thứ tự đúng                   | `[ordering]`                     |
| `matching`                 | `option` = vế trái, `meta.match` = vế phải | `[matching]`, dòng `trái = phải` |

Mỗi câu có thêm `points` (thẻ `[2 points]`, mặc định 1), `explanation` (dòng `Giải thích: ...`). Điểm bài = 10 × điểm đạt / tổng điểm. Ví dụ đầy đủ: `EXAM_TEXT_TEMPLATE` trong `src/utils/convertTextToExample.ts`.

Thêm dạng mới: class ở backend + nhánh trong `questionTypes.ts` (parse, `questionIssue`, `gradeQuestion`) + component trả lời ở `exam/[subject]/_components/answers/` + form ở `exam-editor/QuestionEditor.tsx`.

## 10. Thích / yêu thích và lượt thi

- `likes`, `favorites`: khóa chính `(user_id, example_id)` + `created_at`; có dòng = đang thích / yêu thích. API vẫn trả `user_action: { like, favorited }` (tính bằng `withExists` trong scope `withAll`). `examples.count_like` chỉ đổi khi thật sự thêm / xóa dòng.
- `attempts`: mỗi lần nộp bài 1 dòng (`score` thang 10, `earned_points`, `total_points`, số câu đúng / sai / bỏ trống, `duration_seconds`, `answers`). `POST /examples/{slug}/attempts` (server kiểm tra 0–10, từ chối khi chưa trả lời câu nào); `GET /examples/{slug}/leaderboard` = điểm cao nhất mỗi người + của tôi + 5 lượt gần nhất.
- Client (`exam/[subject]/_components/Contest.tsx`): gửi khi làm xong; rời trang mà đã trả lời ≥ 1 câu thì gửi bằng `sendBeacon`; vòng "Làm lại câu sai" không tính lượt; "Làm lại bài thi" = lượt mới.
