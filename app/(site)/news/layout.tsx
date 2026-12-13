import { Footer } from "@/components/site/Footer";

export default function NewsLayout({ children }: LayoutProps<"/news">) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
