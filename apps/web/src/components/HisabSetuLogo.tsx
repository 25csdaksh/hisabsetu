export function HisabSetuLogo({
  height = 38,
  variant = "dark",
}: {
  size?: number;
  height?: number;
  variant?: "dark" | "light";
}) {
  const src = variant === "light" ? "/hisabsetu-logo-light.png" : "/hisabsetu-logo.png";
  return (
    <img
      src={src}
      alt="HisabSetu — Your Money. Your Hisab. Your Control."
      style={{ height: `${height}px`, width: "auto" }}
      className="object-contain"
    />
  );
}
