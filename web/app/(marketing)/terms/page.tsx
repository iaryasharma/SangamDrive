import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service — SangamDrive",
  description:
    "Terms governing use of the SangamDrive multi–Google Drive gateway.",
};

export default function TermsOfServicePage() {
  return (
    <LegalPage
      title="Terms of Service"
      description={`These Terms of Service (“Terms”) govern your access to and use of ${SITE.name}. By creating an account or using the service, you agree to these Terms.`}
      sections={[
        {
          id: "service",
          title: "The service",
          body: (
            <>
              <p>
                {SITE.name} provides software that helps you connect Google Drive
                accounts and manage file metadata and actions through a unified
                interface. File contents remain stored in Google Drive under your
                Google accounts.
              </p>
              <p>
                The service is provided as an open-source / student-friendly
                project and may change, break, or shut down without long notice.
                Self-hosted instances you run yourself are under your control and
                your responsibility.
              </p>
            </>
          ),
        },
        {
          id: "eligibility",
          title: "Eligibility and accounts",
          body: (
            <ul>
              <li>You must be legally able to use Google accounts and this service.</li>
              <li>You are responsible for your login credentials and for activity under your account.</li>
              <li>You must only connect Google accounts you own or are authorized to manage.</li>
              <li>
                You agree to our{" "}
                <Link href="/acceptable-use">Acceptable Use Policy</Link>.
              </li>
            </ul>
          ),
        },
        {
          id: "google",
          title: "Google Drive and third parties",
          body: (
            <>
              <p>
                Connecting Drive requires agreeing to Google’s terms and consent
                screens. Google may revoke access, change APIs, or show
                unverified-app warnings for apps that have not completed Google’s
                verification. {SITE.name} is <strong>not</strong> affiliated with
                Google LLC.
              </p>
              <p>
                Your use of Google services remains subject to Google’s policies.
                We are not responsible for Google outages, quota limits,
                account suspensions, or Drive data loss on Google’s side.
              </p>
            </>
          ),
        },
        {
          id: "your-content",
          title: "Your content and permissions",
          body: (
            <>
              <p>
                You retain ownership of your files. By using {SITE.name}, you
                grant us permission to access and process Google Drive data as
                needed to provide the features you use (list, upload, preview,
                delete, sync), according to the OAuth permissions you grant.
              </p>
              <p>
                Deletes performed in {SITE.name} are intended to delete the
                corresponding Google Drive file after Google confirms deletion.
                Use delete carefully.
              </p>
            </>
          ),
        },
        {
          id: "acceptable-use",
          title: "Acceptable use",
          body: (
            <p>
              You must not misuse the service. See the full{" "}
              <Link href="/acceptable-use">Acceptable Use Policy</Link>. We may
              suspend accounts that violate these Terms or that policy.
            </p>
          ),
        },
        {
          id: "availability",
          title: "Availability and changes",
          body: (
            <p>
              We may modify features, limit uploads, require reconnecting Drive
              accounts, or discontinue the hosted service. We try to keep the
              open-source code available on GitHub so you can self-host if the
              hosted instance changes.
            </p>
          ),
        },
        {
          id: "disclaimers",
          title: "Disclaimers",
          body: (
            <p>
              THE SERVICE IS PROVIDED “AS IS” AND “AS AVAILABLE,” WITHOUT
              WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING
              MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND
              NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE
              UNINTERRUPTED, ERROR-FREE, OR SECURE.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Limitation of liability",
          body: (
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, {SITE.name.toUpperCase()}{" "}
              AND ITS CONTRIBUTORS WILL NOT BE LIABLE FOR ANY INDIRECT,
              INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY
              LOSS OF DATA, PROFITS, OR BUSINESS, ARISING FROM YOUR USE OF THE
              SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM RELATING TO THE SERVICE
              WILL NOT EXCEED THE GREATER OF (A) AMOUNTS YOU PAID US FOR THE
              SERVICE IN THE PRIOR 12 MONTHS (IF ANY) OR (B) USD $0 IF THE
              SERVICE IS PROVIDED FREE OF CHARGE.
            </p>
          ),
        },
        {
          id: "indemnity",
          title: "Indemnity",
          body: (
            <p>
              You agree to defend and indemnify {SITE.name} and its contributors
              against claims arising from your misuse of the service, your
              content, or your violation of these Terms or applicable law.
            </p>
          ),
        },
        {
          id: "law",
          title: "Governing law",
          body: (
            <p>
              These Terms are governed by the laws applicable in the operator’s
              primary place of residence/business, without regard to conflict of
              law rules, unless mandatory consumer protections in your country
              say otherwise.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              Questions about these Terms: <Link href="/contact">Contact</Link>
              {SITE.supportEmail ? (
                <>
                  {" "}
                  or{" "}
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
