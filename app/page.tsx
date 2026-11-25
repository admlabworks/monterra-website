import SiteFx from "@/components/SiteFx";
import Maintenance from "@/components/Maintenance";
import {
  headerHtml,
  heroHtml,
  highlightHtml,
  scrolljackingHtml,
  textImageHtml,
  footerHtml,
} from "@/components/sections";

// Set to false (or remove this block) to bring the live site back.
const MAINTENANCE_MODE = true;

export default function Page() {
  if (MAINTENANCE_MODE) return <Maintenance />;
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: headerHtml }} />
      <div dangerouslySetInnerHTML={{ __html: heroHtml }} />
      <div dangerouslySetInnerHTML={{ __html: highlightHtml }} />
      <div dangerouslySetInnerHTML={{ __html: scrolljackingHtml }} />
      <div dangerouslySetInnerHTML={{ __html: textImageHtml }} />
      <div className="footer-slot" dangerouslySetInnerHTML={{ __html: footerHtml }} />
      <SiteFx />
    </>
  );
}
