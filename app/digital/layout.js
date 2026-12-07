
import "./digital.css";

export const metadata = {
  title: "Digital Products | OnionFrys",
  description: "Discover digital products, creative resources and useful tools.",
};

export default function DigitalLayout({ children }) {
  return <div className="digital-store">{children}</div>;
}
