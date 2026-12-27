import { redirect } from "next/navigation";

export default function AdminCompletedRedirectPage() {
  redirect("/admin/status");
}
