import { t } from "@/lib/i18n";

/** Brand logo: chibi character artwork, with the app name unless `markOnly`. */
export function Logo({ size = 40, markOnly = false }: { size?: number; markOnly?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src="/brand/logo.png"
        width={size}
        height={size}
        alt={markOnly ? t.appName : ""}
        className="rounded-xl bg-white object-cover ring-1 ring-line"
      />
      {!markOnly && (
        <span className="font-extrabold tracking-tight" style={{ fontSize: size * 0.5 }}>
          {t.appName}
        </span>
      )}
    </span>
  );
}
