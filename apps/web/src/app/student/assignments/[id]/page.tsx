import { Player } from "./player";

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Player assignmentId={id} />;
}
