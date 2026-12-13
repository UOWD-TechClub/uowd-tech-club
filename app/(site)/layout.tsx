import { Header } from "@/components/site/Header";
import { StartupIntro } from "@/components/site/StartupIntro";
import { DirectionalCursor } from "@/components/site/DirectionalCursor";
import { AdaptiveScrollbar } from "@/components/site/AdaptiveScrollbar";
import { AudioToggle } from "@/components/site/AudioToggle";
import "@/components/site/DirectionalCursor.css";

// The public site's chrome: the startup intro, the custom cursor and
// scrollbar, the header and the audio toggle. The admin portal (app/admin)
// sits outside this group and has none of it.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <DirectionalCursor />
      <AdaptiveScrollbar />
      <StartupIntro />
      <noscript>
        <style>{`
          .startup-intro { display: none !important; }
          body { overflow: auto !important; }
          .site-brand { visibility: visible !important; }
        `}</style>
      </noscript>
      <div className="site-shell" id="site-content">
        <Header />
        {children}
        <AudioToggle />
      </div>
    </>
  );
}
