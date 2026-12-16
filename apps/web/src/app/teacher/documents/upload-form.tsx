"use client";

import {
  ApiError,
  createApiClient,
  documentKindForFiles,
  sha256Hex,
  titleFromFileName,
  type DuplicateDocument,
  type UnitOption,
  type UploadTarget,
} from "@cts/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { buttonClass, Field, inputClass, ProgressBar } from "@/components/ui";
import { t } from "@/lib/i18n";

const api = createApiClient({ baseUrl: "" });
const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

type Phase =
  | { kind: "idle" }
  | { kind: "hashing" }
  | { kind: "uploading"; percent: number }
  | { kind: "finishing" }
  | { kind: "done" }
  | { kind: "duplicate"; document: DuplicateDocument }
  | { kind: "error"; message: string };

/** PUT one file with progress (fetch has no upload progress). Relative URLs use the /api proxy. */
function putWithProgress(target: UploadTarget, file: File, onProgress: (loaded: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(target.method, target.url);
    for (const [k, v] of Object.entries(target.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`${xhr.status}`));
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(file);
  });
}

export function UploadForm({ defaultGrade }: { defaultGrade: number }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState(defaultGrade);
  const [unitId, setUnitId] = useState("");
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  // Remounts the file input after an upload so the same file can be picked again.
  const [inputKey, setInputKey] = useState(0);

  useEffect(() => {
    let live = true;
    api
      .listUnits(grade)
      .then((r) => live && setUnits(r.units))
      .catch(() => live && setUnits([]));
    return () => {
      live = false;
    };
  }, [grade]);

  const kind = documentKindForFiles(files);
  const busy = phase.kind === "hashing" || phase.kind === "uploading" || phase.kind === "finishing";

  function onPick(list: FileList | null) {
    const picked = Array.from(list ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true }),
    );
    setFiles(picked);
    setPhase({ kind: "idle" });
    if (picked[0] && !title) setTitle(titleFromFileName(picked[0].name));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!kind) return;
    try {
      setPhase({ kind: "hashing" });
      const meta = await Promise.all(
        files.map(async (f) => ({
          sha256: await sha256Hex(new Uint8Array(await f.arrayBuffer())),
          size: f.size,
          contentType: f.type,
        })),
      );
      const input = { title, kind, gradeLevel: grade, unitId: unitId || null, files: meta };
      const plan = await api.createUpload(input);

      const total = files.reduce((n, f) => n + f.size, 0);
      const loaded = files.map(() => 0);
      setPhase({ kind: "uploading", percent: 0 });
      // One at a time: phones and school Wi-Fi do better with a single stream.
      for (const [i, target] of plan.uploads.entries()) {
        await putWithProgress(target, files[i]!, (n) => {
          loaded[i] = n;
          const sum = loaded.reduce((a, b) => a + b, 0);
          setPhase({ kind: "uploading", percent: Math.round((sum / total) * 100) });
        });
      }
      setPhase({ kind: "finishing" });
      await api.completeUpload({ ...input, uploadId: plan.uploadId });
      setPhase({ kind: "done" });
      setFiles([]);
      setTitle("");
      setInputKey((k) => k + 1);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === "duplicate") {
        setPhase({ kind: "duplicate", document: err.body.document as DuplicateDocument });
      } else {
        setPhase({ kind: "error", message: t.documents.failed });
      }
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-card border border-b-4 border-line bg-white p-5"
    >
      <Field label={t.documents.files}>
        <input
          key={inputKey}
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
          onChange={(e) => onPick(e.target.files)}
          disabled={busy}
          className="block w-full rounded-xl border-2 border-dashed border-slate-400 bg-canvas p-4 text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-primary-soft file:px-5 file:font-bold file:text-primary-dark"
        />
        <span className="block text-sm text-muted">{t.documents.filesHint}</span>
      </Field>
      {files.length > 0 && !kind && (
        <p role="alert" className="text-sm font-bold text-danger">
          {t.documents.mixedFiles}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem_1fr]">
        <Field label={t.documents.docTitle}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            className={`${inputClass} w-full`}
          />
        </Field>
        <Field label={t.documents.grade}>
          <select
            value={grade}
            onChange={(e) => {
              setGrade(Number(e.target.value));
              setUnitId("");
            }}
            className={`${inputClass} w-full`}
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {t.documents.grade} {g}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.documents.unit}>
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className={`${inputClass} w-full`}
          >
            <option value="">{t.documents.noUnit}</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                Unit {u.number}: {u.title}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={!kind || busy || !title.trim()} className={buttonClass()}>
          {t.documents.upload}
        </button>
        <Status phase={phase} />
      </div>
    </form>
  );
}

function Status({ phase }: { phase: Phase }) {
  switch (phase.kind) {
    case "idle":
      return null;
    case "hashing":
      return <span className="text-sm text-muted">{t.documents.hashing}</span>;
    case "uploading":
      return (
        <span className="flex items-center gap-2 text-sm text-muted">
          {t.documents.uploading}
          <span className="w-40">
            <ProgressBar value={phase.percent / 100} label={t.documents.uploading} />
          </span>
          {phase.percent}%
        </span>
      );
    case "finishing":
      return <span className="text-sm text-muted">{t.documents.finishing}</span>;
    case "done":
      return <span className="text-sm font-bold text-primary-dark">{t.documents.done}</span>;
    case "duplicate":
      return (
        <span role="alert" className="text-sm font-bold text-accent-dark">
          {t.documents.duplicate}{" "}
          <a
            href={`/api/documents/${phase.document.id}/files/0`}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {phase.document.title}
          </a>
        </span>
      );
    case "error":
      return (
        <span role="alert" className="text-sm font-bold text-danger">
          {phase.message}
        </span>
      );
  }
}
