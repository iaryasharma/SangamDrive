import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy — SangamDrive",
  description:
    "How SangamDrive collects, uses, and protects account data and Google Drive connection information.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description={`This Privacy Policy explains how ${SITE.name} handles information when you use our website and services. ${SITE.name} is a gateway that helps you manage multiple Google Drive accounts; your file contents stay in Google Drive.`}
      sections={[
        {
          id: "who-we-are",
          title: "Who we are",
          body: (
            <>
              <p>
                {SITE.name} (“we”, “us”) provides a web application that lets you
                sign in once and connect one or more Google Drive accounts to
                view storage, browse metadata, upload, preview, and delete files
                through a unified dashboard.
              </p>
              <p>
                Project source:{" "}
                <a href={SITE.github} target="_blank" rel="noreferrer">
                  {SITE.github}
                </a>
                . Contact options are listed on our{" "}
                <Link href="/contact">Contact</Link> page.
              </p>
            </>
          ),
        },
        {
          id: "what-we-collect",
          title: "What we collect",
          body: (
            <>
              <p>Depending on how you use {SITE.name}, we may process:</p>
              <ul>
                <li>
                  <strong>Account information</strong> — email address and
                  authentication data managed via our auth provider (Supabase
                  Auth), including session cookies.
                </li>
                <li>
                  <strong>Google Drive connection data</strong> — Google account
                  email, OAuth tokens (access and refresh) stored encrypted at
                  rest, connection status, and storage quota summaries returned
                  by Google.
                </li>
                <li>
                  <strong>File metadata</strong> — names, sizes, MIME types,
                  folder relationships, Google file IDs, and similar metadata
                  needed to list and manage files in the dashboard. We do{" "}
                  <strong>not</strong> permanently store your file bytes on
                  SangamDrive servers.
                </li>
                <li>
                  <strong>Usage and diagnostics</strong> — basic operational
                  logs (for example request errors) that should not include
                  tokens or file contents.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "google-drive",
          title: "Google Drive access",
          body: (
            <>
              <p>
                When you choose <strong>Connect Drive</strong>, you authorize{" "}
                {SITE.name} to access Google Drive using Google OAuth. The scopes
                we request are shown on Google’s consent screen (currently full
                Drive access so we can sync folders and manage gateway files).
              </p>
              <p>
                Uploads are streamed through our upload service to Google Drive.
                Previews and downloads are fetched from Google on demand using
                your connected account tokens. File contents are not kept as a
                SangamDrive-hosted copy.
              </p>
              <p>
                You can disconnect a Google account in the product. Disconnecting
                removes our stored tokens and related metadata for that
                connection; it does not delete files in your Google Drive unless
                you explicitly delete them in {SITE.name}.
              </p>
            </>
          ),
        },
        {
          id: "how-we-use",
          title: "How we use information",
          body: (
            <ul>
              <li>Provide and maintain the dashboard and upload features</li>
              <li>Authenticate you and keep you signed in</li>
              <li>Refresh Google access tokens so connections keep working</li>
              <li>Show combined storage and file lists across accounts</li>
              <li>Improve reliability and fix bugs</li>
              <li>Respond to support requests you send us</li>
            </ul>
          ),
        },
        {
          id: "sharing",
          title: "Sharing and processors",
          body: (
            <>
              <p>
                We do not sell your personal information. We use infrastructure
                providers necessary to run the service, which may include:
              </p>
              <ul>
                <li>Supabase (authentication and database)</li>
                <li>Hosting providers for the web app and upload service (for example Vercel and Render)</li>
                <li>Google (Drive API — your files remain under your Google accounts)</li>
              </ul>
              <p>
                These providers process data on our behalf under their own terms
                and privacy policies.
              </p>
            </>
          ),
        },
        {
          id: "retention",
          title: "Retention and deletion",
          body: (
            <>
              <p>
                We keep account and connection data while your account is active.
                You may delete connected Drive accounts in-app. You may request
                deletion of your {SITE.name} account via{" "}
                <Link href="/contact">Contact</Link>; we will remove stored
                account records and encrypted tokens we control, subject to any
                short-lived backups or logs required for security.
              </p>
              <p>
                Deleting your {SITE.name} account does not automatically delete
                files in Google Drive.
              </p>
            </>
          ),
        },
        {
          id: "security",
          title: "Security",
          body: (
            <p>
              Drive refresh tokens are encrypted at rest. Sessions use secure
              cookie-based auth. Traffic should be served over HTTPS in
              production. See also our{" "}
              <Link href="/security">Security</Link> page. No method of
              transmission or storage is 100% secure; please use strong passwords
              and only connect accounts you control.
            </p>
          ),
        },
        {
          id: "cookies",
          title: "Cookies and similar tech",
          body: (
            <p>
              We use essential cookies (and similar storage) to keep you signed
              in and protect auth flows (for example OAuth state). We do not use
              advertising trackers as part of the core product.
            </p>
          ),
        },
        {
          id: "children",
          title: "Children",
          body: (
            <p>
              {SITE.name} is not directed to children under 13 (or the minimum
              age required in your country). Do not use the service if you are
              under that age.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          body: (
            <p>
              We may update this Privacy Policy. We will change the effective
              date above and, when appropriate, provide additional notice in the
              product or repository.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              Privacy questions: <Link href="/contact">Contact us</Link>
              {SITE.supportEmail ? (
                <>
                  {" "}
                  or email{" "}
                  <a href={`mailto:${SITE.supportEmail}`}>
                    {SITE.supportEmail}
                  </a>
                </>
              ) : null}
              .
            </p>
          ),
        },
      ]}
    />
  );
}
