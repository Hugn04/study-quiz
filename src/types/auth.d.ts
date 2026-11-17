export interface LoginInfo {
  email: string;
  password: string;
}

/** access_token từ popup Google (useGoogleLogin). */
export interface GoogleLoginInfo {
  googleAccessToken: string;
}

export interface User {
  id: number;
  /** Định danh công khai trên URL: /profile/<uuid> */
  uuid: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  /** false = bị quản lý chặn tạo đề thi mới. */
  can_create_exams?: boolean;
}
export interface UserLogin {
  user: User;
  token: string;
}
export interface UserProfile extends User {
  banner: string;
  examples: BaseExample[];
}

export interface UserAction {
  id: number;
  like: boolean;
  favorited: boolean;
  /** Điểm cao nhất của tôi ở đề này (thang 10); null / thiếu = chưa làm. */
  best_score?: number | null;
  user_id: number;
  example_id: number;
}

export interface AuthContextType {
  user: User | null;
  login: (info: LoginInfo | GoogleLoginInfo) => Promise<boolean>;
  logout: () => Promise<void>;
  auth: (redirect?: boolean) => Promise<boolean>;
  /** Lý do phiên vừa kết thúc ngoài ý muốn (để không hiện thêm toast "phải đăng nhập"). */
  endedReason: "banned" | null;
}
