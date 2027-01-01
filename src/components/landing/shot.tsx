import { getStoredTheme, resolveTheme } from "@/lib/theme";

const files = import.meta.glob<string>("../../assets/landing/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

const src = (name: string) => files[`../../assets/landing/${name}.webp`];

interface ShotProps {
  name: string;
  alt: string;
  width: number;
  height: number;
  mobile?: { width: number; height: number };
  eager?: boolean;
  className?: string;
}

export function Shot({ name, alt, width, height, mobile, eager, className }: ShotProps) {
  const theme = resolveTheme(getStoredTheme());

  return (
    <div className={className}>
      <picture>
        {mobile && (
          <source media="(max-width: 767px)" srcSet={src(`${name}-mobile-${theme}`)} {...mobile} />
        )}
        <img
          src={src(`${name}-${theme}`)}
          alt={alt}
          width={width}
          height={height}
          loading={eager ? "eager" : "lazy"}
          className="block h-auto w-full"
        />
      </picture>
    </div>
  );
}
