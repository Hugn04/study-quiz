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
  /** Định danh trên URL: /profile/@<slug> */
  slug: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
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
  user_id: number;
  example_id: number;
}

export interface AuthContextType {
  user: User | null;
  login: (info: LoginInfo | GoogleLoginInfo) => Promise<boolean>;
  logout: () => Promise<void>;
  auth: (redirect?: boolean) => Promise<boolean>;
}
