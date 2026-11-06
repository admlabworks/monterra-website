import SiteFx from "@/components/SiteFx";
import {
  headerHtml,
  heroHtml,
  highlightHtml,
  scrolljackingHtml,
  textImageHtml,
  footerHtml,
} from "@/components/sections";

export default function Page() {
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
