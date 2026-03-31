import React from "react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

export function Logo({
  size = "md",
  showText = true,
  className = "",
}: LogoProps) {
  const logoUrl =
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663458080451/PU9Hy9fdb5LgMbYBgjtgQB/Companylogo_bba84062.webp";

  const sizeMap = {
    sm: { img: "h-8", container: "gap-2" },
    md: { img: "h-10", container: "gap-3" },
    lg: { img: "h-12", container: "gap-4" },
  };

  const sizes = sizeMap[size];

  return (
    <div className={`flex items-center ${sizes.container} ${className}`}>
      <img
        src={logoUrl}
        alt="ClassBoxes Logo"
        className={`${sizes.img} w-auto object-contain`}
      />
      {showText && (
        <span className="font-bold text-lg text-foreground hidden sm:inline">
          ClassBoxes
        </span>
      )}
    </div>
  );
}
