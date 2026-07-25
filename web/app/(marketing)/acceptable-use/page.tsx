import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Acceptable Use Policy — SangamDrive",
  description:
    "Rules for acceptable use of SangamDrive and connected Google Drive accounts.",
};

export default function AcceptableUsePage() {
  return (
    <LegalPage
      title="Acceptable Use Policy"
      description={`This Acceptable Use Policy (“AUP”) is part of the ${SITE.name} Terms. It describes prohibited uses of the service and connected Google accounts.`}
      sections={[
        {
          id: "purpose",
          title: "Purpose",
          body: (
            <p>
              {SITE.name} is meant to help people manage their own Google Drive
              storage more easily. It must not be used to harm others, violate
              Google’s rules, or break the law.
            </p>
          ),
        },
        {
          id: "allowed",
          title: "Allowed use",
          body: (
            <ul>
              <li>Connecting Google accounts you own or are authorized to manage</li>
              <li>Uploading, organizing, previewing, and deleting your own files</li>
              <li>Using the open-source code to self-host for personal or educational purposes under the project license</li>
            </ul>
          ),
        },
        {
          id: "prohibited",
          title: "Prohibited use",
          body: (
            <>
              <p>You must not:</p>
              <ul>
                <li>Connect accounts you do not have permission to access</li>
                <li>Upload or distribute illegal content, malware, or material that infringes others’ rights</li>
                <li>Attempt to bypass security, scrape the service abusively, or disrupt infrastructure</li>
                <li>Use the service to spam, phish, or run unauthorized automation against Google or third parties</li>
                <li>Resell the hosted service as your own without permission</li>
                <li>Misrepresent the app as an official Google product</li>
              </ul>
            </>
          ),
        },
        {
          id: "enforcement",
          title: "Enforcement",
          body: (
            <p>
              We may investigate suspected violations and suspend or terminate
              access. We may also report abuse to Google or law enforcement when
              required.
            </p>
          ),
        },
        {
          id: "related",
          title: "Related documents",
          body: (
            <p>
              See also our <Link href="/terms">Terms of Service</Link>,{" "}
              <Link href="/privacy">Privacy Policy</Link>, and{" "}
              <Link href="/security">Security</Link> overview.
            </p>
          ),
        },
      ]}
    />
  );
}
