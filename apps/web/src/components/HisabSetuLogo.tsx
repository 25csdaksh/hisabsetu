export function HisabSetuLogo({ height = 38 }: { size?: number; height?: number }) {
  return (
    <img
      src="/hisabsetu-logo.png"
      alt="HisabSetu — Your Money. Your Hisab. Your Control."
      style={{ height: `${height}px`, width: "auto" }}
      className="object-contain"
    />
  );
}
