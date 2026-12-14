import type { Messages } from "./vi";

/** English UI text (secondary language). */
export const en: Messages = {
  appName: "CTS English",
  signIn: {
    title: "Sign in",
    identifier: "Email or username",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in...",
    failed: "Wrong username or password.",
    networkError: "Cannot reach the server. Try again later.",
  },
  signOut: "Sign out",
  roles: { admin: "Admin", teacher: "Teacher", student: "Student", parent: "Parent" },
  nav: {
    teacherHome: "Overview",
    students: "Students",
    documents: "Documents",
    content: "Content",
    adminHome: "Admin",
    teachers: "Teachers",
    studentHome: "Today",
    assignments: "Assignments",
    review: "Review",
    me: "Me",
  },
  teacher: {
    welcome: "Hello",
    studentsTitle: "Your students",
    noStudents: "No students yet.",
    grade: "Grade",
    username: "Username",
  },
  admin: { welcome: "Admin", teachersSoon: "Teacher management comes in a later step." },
  student: {
    hello: "Hi",
    today: "Nothing for today yet.",
    assignments: "No assignments yet.",
    review: "No review cards yet.",
  },
  comingSoon: "Coming soon",
  loading: "Loading...",
};
