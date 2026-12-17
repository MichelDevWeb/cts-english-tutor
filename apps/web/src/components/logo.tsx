import icon from "@/app/icon.svg";
import { t } from "@/lib/i18n";

/** Brand logo: the favicon artwork, with the app name unless `markOnly`. */
export function Logo({ size = 40, markOnly = false }: { size?: number; markOnly?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={icon.src} width={size} height={size} alt={markOnly ? t.appName : ""} />
      {!markOnly && (
        <span className="font-extrabold tracking-tight" style={{ fontSize: size * 0.5 }}>
          {t.appName}
        </span>
      )}
    </span>
  );
}
