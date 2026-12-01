import { FileDown } from "lucide-react";

// MBM India's BIFMA-certified chair brochure (PDF in /public/catalogues).
export const MBM_CATALOGUE = "/catalogues/mbm-bifma-catalogue.pdf";
export const isMbmProduct = (product) => product?.slug?.startsWith("mbm-");

export function CatalogueLink({ className = "" }) {
  return (
    <a
      href={MBM_CATALOGUE}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-3 rounded-2xl border border-border bg-beige/40 p-4 transition-colors hover:border-brand ${className}`}>

      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
        <FileDown size={20} />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-charcoal">Download BIFMA Catalogue</span>
        <span className="block text-sm text-warmbrown/75">
          MBM India's full chair range with TÜV Rheinland test certificates (PDF, 5 MB)
        </span>
      </span>
    </a>);

}
