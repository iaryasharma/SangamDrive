import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security — SangamDrive",
  description:
    "How SangamDrive handles tokens, file streaming, and account security.",
};

export default function SecurityPage() {
  return (
    <LegalPage
      title="Security"
      description={`${SITE.name} is designed so your file bytes stay in Google Drive. This page summarizes how we think about security — useful for users and for OAuth reviewers.`}
      sections={[
        {
          id: "principles",
          title: "Principles",
          body: (
            <ul>
              <li>
                <strong>No file warehouse</strong> — uploads stream to Google;
                we do not keep a permanent copy of file contents on SangamDrive
                disks.
              </li>
              <li>
                <strong>Encrypted Drive tokens</strong> — refresh tokens are
                encrypted at rest with an application encryption key.
              </li>
              <li>
                <strong>Separate logins</strong> — platform login (SangamDrive
                account) is separate from Google Drive OAuth connections.
              </li>
              <li>
                <strong>HTTPS in production</strong> — hosted deployments should
                only be served over HTTPS.
              </li>
            </ul>
          ),
        },
        {
          id: "data",
          title: "What we store",
          body: (
            <p>
              Account email, encrypted OAuth tokens, connection status, storage
              summaries, and file metadata needed for the dashboard. Details are
              in the <Link href="/privacy">Privacy Policy</Link>.
            </p>
          ),
        },
        {
          id: "google-oauth",
          title: "Google OAuth",
          body: (
            <>
              <p>
                Drive access uses Google’s OAuth consent screen. You can revoke
                access anytime in your Google Account permissions, and you can
                disconnect accounts inside {SITE.name}.
              </p>
              <p>
                If the Google Cloud project is unpublished or unverified, Google
                may show an “unverified app” warning. That is Google’s process,
                not a SangamDrive phishing page — confirm the redirect URL
                matches this site before continuing.
              </p>
            </>
          ),
        },
        {
          id: "your-responsibilities",
          title: "Your responsibilities",
          body: (
            <ul>
              <li>Use strong unique passwords for your SangamDrive account</li>
              <li>Only connect Google accounts you control</li>
              <li>Sign out on shared devices</li>
              <li>Review connected apps in your Google Account settings periodically</li>
            </ul>
          ),
        },
        {
          id: "reporting",
          title: "Reporting a vulnerability",
          body: (
            <p>
              If you believe you found a security issue, please report it
              privately via <Link href="/contact">Contact</Link> or a GitHub
              security advisory on{" "}
              <a href={SITE.github} target="_blank" rel="noreferrer">
                the repository
              </a>
              . Do not post exploit details publicly before we can respond.
            </p>
          ),
        },
      ]}
    />
  );
}
