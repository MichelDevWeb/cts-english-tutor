/** Vietnamese UI text (default language). Keys are shared by web and mobile. */
export const vi = {
  appName: "CTS English",
  signIn: {
    title: "Đăng nhập",
    identifier: "Email hoặc tên đăng nhập",
    password: "Mật khẩu",
    submit: "Đăng nhập",
    submitting: "Đang đăng nhập...",
    failed: "Sai tên đăng nhập hoặc mật khẩu.",
    networkError: "Không kết nối được máy chủ. Thử lại sau.",
  },
  signOut: "Đăng xuất",
  roles: { admin: "Quản trị", teacher: "Giáo viên", student: "Học sinh", parent: "Phụ huynh" },
  nav: {
    teacherHome: "Tổng quan",
    students: "Học sinh",
    documents: "Tài liệu",
    content: "Nội dung",
    adminHome: "Quản trị",
    teachers: "Giáo viên",
    studentHome: "Hôm nay",
    assignments: "Bài tập",
    review: "Ôn tập",
    me: "Tôi",
  },
  teacher: {
    welcome: "Xin chào",
    studentsTitle: "Học sinh của bạn",
    noStudents: "Chưa có học sinh nào.",
    grade: "Lớp",
    username: "Tên đăng nhập",
  },
  admin: { welcome: "Trang quản trị", teachersSoon: "Quản lý giáo viên sẽ có ở bước sau." },
  student: {
    hello: "Chào",
    today: "Hôm nay chưa có bài nào.",
    assignments: "Chưa có bài tập.",
    review: "Chưa có thẻ ôn tập.",
  },
  comingSoon: "Sắp có",
  loading: "Đang tải...",
} as const;

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Messages = Widen<typeof vi>;
