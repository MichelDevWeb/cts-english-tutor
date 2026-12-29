import { ApiError } from "@cts/shared";
import { notFound } from "next/navigation";
import { serverApi } from "@/lib/session";
import { AttemptReview } from "./attempt-review";

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { attempt } = await (await serverApi()).getAttemptForTeacher(id).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  return <AttemptReview initial={attempt} />;
}
