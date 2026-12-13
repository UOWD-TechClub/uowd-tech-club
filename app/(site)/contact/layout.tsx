import { Footer } from "@/components/site/Footer";

export default function ContactLayout({ children }: LayoutProps<"/contact">) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
