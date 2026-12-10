
import Image from "next/image";
import Link from "next/link";

export default function SiteLogo({
  href = "/",
  className = "",
  width = 150,
  height = 48,
}) {
  return (
    <Link
      href={href}
      className={className}
      aria-label="OnionFrys home"
    >
      <Image
        src="/Glossy%20Onion%20Cart%20Logo.png"
        alt="OnionFrys"
        width={width}
        height={height}
        priority
      />
    </Link>
  );
}
