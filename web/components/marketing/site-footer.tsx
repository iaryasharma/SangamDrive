import Link from "next/link";
import { SangamBrandLink } from "@/components/brand/sangam-logo";

type SiteFooterProps = {
  /** Show landing-page anchors (home only). */
  showLandingAnchors?: boolean;
};

export function SiteFooter({ showLandingAnchors = false }: SiteFooterProps) {
  return (
    <footer className="bg-footer text-footer-text">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SangamBrandLink markSize={36} wordmarkHeight={30} onDark />
            <p className="mt-3 max-w-sm text-[14px] leading-[1.55] text-footer-muted">
              SangamDrive — many streams, one confluence. Manage multiple
              Google Drive accounts from one dashboard; files stay in Google.
            </p>
          </div>
          <nav
            className="flex flex-wrap gap-x-5 gap-y-3 text-[14px] leading-[1.55] text-footer-muted"
            aria-label="Footer"
          >
            {showLandingAnchors ? (
              <>
                <a
                  href="#problem"
                  className="transition-colors hover:text-footer-text"
                >
                  Problem
                </a>
                <a
                  href="#how-it-works"
                  className="transition-colors hover:text-footer-text"
                >
                  Product
                </a>
                <a
                  href="#features"
                  className="transition-colors hover:text-footer-text"
                >
                  Features
                </a>
                <a
                  href="#faq"
                  className="transition-colors hover:text-footer-text"
                >
                  FAQ
                </a>
              </>
            ) : (
              <Link href="/" className="transition-colors hover:text-footer-text">
                Home
              </Link>
            )}
            <Link
              href="/security"
              className="transition-colors hover:text-footer-text"
            >
              Security
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-footer-text"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-footer-text"
            >
              Terms
            </Link>
            <Link
              href="/acceptable-use"
              className="transition-colors hover:text-footer-text"
            >
              Acceptable use
            </Link>
            <Link
              href="/contact"
              className="transition-colors hover:text-footer-text"
            >
              Contact
            </Link>
            <Link
              href="/login"
              className="transition-colors hover:text-footer-text"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="transition-colors hover:text-footer-text"
            >
              Sign up
            </Link>
          </nav>
        </div>
        <p className="text-[12px] leading-[1.5] text-footer-muted">
          © {new Date().getFullYear()} SangamDrive. Open source. Not affiliated
          with Google.
        </p>
      </div>
    </footer>
  );
}
