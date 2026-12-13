import { Footer } from "@/components/site/Footer";

export default function GalleryLayout({ children }: LayoutProps<"/gallery">) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
