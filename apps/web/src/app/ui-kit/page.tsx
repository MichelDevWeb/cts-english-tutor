import { SKILLS } from "@cts/shared";
import { Target } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DataTable } from "@/components/data-table";
import { Logo } from "@/components/logo";
import { Mascot, MASCOT_POSES } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { ContentReview } from "@/components/templates/content-review";
import { ExamList } from "@/components/templates/exam-list";
import { StudentToday } from "@/components/templates/student-today";
import { UnitPath } from "@/components/templates/unit-path";
import { SkillBadge, SkillTile } from "@/components/skill";
import { WeekStrip } from "@/components/week-strip";
import {
  Avatar,
  Badge,
  buttonClass,
  Card,
  choiceClass,
  ChoiceContent,
  CountTile,
  EmptyState,
  Field,
  inputClass,
  MoreLink,
  ProgressBar,
  ProgressRing,
  SectionTitle,
  StatTile,
} from "@/components/ui";
import { exams, review, studentToday, unitPath } from "./sample-data";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** Component and template previews with sample data. Development only. */
export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-6xl space-y-12 p-4 sm:p-8">
      <Section title="Logo">
        <Card className="flex flex-wrap items-center gap-8">
          <Logo size={64} />
          {[64, 32, 16].map((s) => (
            <Logo key={s} size={s} markOnly />
          ))}
          <div className="rounded-card bg-primary p-5 text-white">
            <Logo size={48} />
          </div>
        </Card>
      </Section>
      <Section title="Mascot">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {MASCOT_POSES.map((pose) => (
            <Card key={pose} className="text-center font-bold">
              <Mascot pose={pose} className="w-full" />
              {pose}
            </Card>
          ))}
        </div>
      </Section>
      <Section title="PageHeader">
        <PageHeader
          title="Bài học Unit 2"
          intro="Từ vựng, ngữ pháp và luyện nghe."
          aside={
            <Card className="flex items-center gap-4">
              <ProgressRing value={0.43} label="Tiến độ" />
              <p className="font-bold">3/7 bài</p>
            </Card>
          }
        >
          <button type="button" className={buttonClass()}>
            Học tiếp
          </button>
        </PageHeader>
      </Section>
      <Section title="Button, Badge, Field, ProgressBar">
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass()}>
              primary
            </button>
            <button type="button" className={buttonClass("secondary")}>
              secondary
            </button>
            <button type="button" className={buttonClass("primary", "lg")}>
              primary lg
            </button>
            <button type="button" disabled className={buttonClass()}>
              disabled
            </button>
          </div>
          <div className="inline-flex gap-3 rounded-card bg-primary-dark p-4">
            <button type="button" className={buttonClass("accent")}>
              accent
            </button>
          </div>
          <button type="button" className={buttonClass("ghost")}>
            ghost
          </button>
          <div className="flex flex-wrap gap-2">
            <Badge>neutral</Badge>
            <Badge tone="primary">primary</Badge>
            <Badge tone="accent">accent</Badge>
            <Badge tone="danger">danger</Badge>
          </div>
          <Field label="Field">
            <input className={`${inputClass} w-full max-w-sm`} placeholder="inputClass" />
          </Field>
          <ProgressBar value={0.6} label="ProgressBar" />
        </Card>
      </Section>
      <Section title="DataTable, EmptyState">
        <DataTable head={["Tên", "Lớp"]}>
          <tr>
            <td>Học sinh mẫu</td>
            <td>6</td>
          </tr>
        </DataTable>
        <Card>
          <EmptyState text="Không tải được dữ liệu." pose="sad" />
        </Card>
      </Section>
      <Section title="SkillTile, SkillBadge">
        <Card className="flex flex-wrap gap-6">
          {SKILLS.map((skill) => (
            <div key={skill} className="flex items-center gap-3">
              <SkillTile skill={skill} />
              <SkillBadge skill={skill} />
            </div>
          ))}
        </Card>
      </Section>
      <Section title="Choice">
        <div className="grid gap-3 sm:grid-cols-2">
          {(["idle", "picked", "correct", "wrong"] as const).map((state, i) => (
            <button key={state} type="button" className={choiceClass(state)}>
              <ChoiceContent letter={"ABCD"[i]!} state={state}>
                {state}
              </ChoiceContent>
            </button>
          ))}
        </div>
      </Section>
      <Section title="SectionTitle, StatTile, CountTile, Avatar, WeekStrip">
        <SectionTitle title="Bài cần làm">
          <MoreLink href="/ui-kit">Tất cả bài tập</MoreLink>
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile icon={<Target size={26} />} value="8.2" label="điểm trung bình" />
          <Card className="flex items-center gap-3">
            <CountTile value={9} unit="ngày" />
            <Avatar name="Nguyễn Minh An" />
          </Card>
          <Card play>
            <WeekStrip
              monday="2027-01-04"
              today="2027-01-05"
              marked={new Set(["2027-01-05", "2027-01-08"])}
            />
          </Card>
        </div>
      </Section>
      <Section title="StudentToday">
        <StudentToday {...studentToday} />
      </Section>
      <Section title="UnitPath">
        <UnitPath {...unitPath} />
      </Section>
      <Section title="ExamList">
        <ExamList exams={exams} />
      </Section>
      <Section title="ContentReview">
        <ContentReview
          {...review}
          actions={
            <>
              <button type="button" className={buttonClass("secondary")}>
                Sửa
              </button>
              <button type="button" className={buttonClass()}>
                Duyệt
              </button>
            </>
          }
        />
      </Section>
    </main>
  );
}
