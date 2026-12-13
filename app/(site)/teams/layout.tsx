import { Footer } from "@/components/site/Footer";

export default function TeamsLayout({ children }: LayoutProps<"/teams">) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
