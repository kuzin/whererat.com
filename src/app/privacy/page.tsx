import type { Metadata } from "next";
import { InfoPageShell, type InfoPageSection } from "@/components/layout/info-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How WhereRat handles data in the catalog, website, and native app.",
  alternates: {
    canonical: "/privacy",
  },
};

const sections: InfoPageSection[] = [
  {
    id: "browsing",
    title: "When you browse",
    body: (
      <p>
        You don&rsquo;t need an account. We use Vercel&rsquo;s analytics to see which pages get visited and how fast
        they load. The only cookie we set is the one that keeps moderators signed in.
      </p>
    ),
  },
  {
    id: "submitting",
    title: "When you send a sighting",
    body: (
      <>
        <ul>
          <li>
            <strong>Your display name</strong>{" "}
            is shown with the sighting once it&rsquo;s approved.
          </li>
          <li>
            <strong>Your email</strong>, if you give one, isn&rsquo;t shown publicly. Moderators can see it, and we use
            it to write to you about your submission.
          </li>
          <li>
            <strong>Your IP address</strong> is used to limit how many submissions come from one place, which keeps
            spam out.
          </li>
        </ul>
        <p>The news emails are separate: you only get them after you confirm by email, and each one has an unsubscribe link.</p>
      </>
    ),
  },
  {
    id: "app",
    title: "The mobile app",
    body: (
      <p>
        The app only reads the public catalog. It has no sign-in and no submissions, and keeps just a temporary cache
        on your device. Apple or Google may collect crash and diagnostic data under their own policies.
      </p>
    ),
  },
  {
    id: "others",
    title: "Other services",
    body: (
      <p>
        Movie details come from IMDb-linked providers, including OMDb, and some posters and stills load from other
        hosts. If you follow a link to IMDb or another site, that site&rsquo;s own terms apply.
      </p>
    ),
  },
  {
    id: "questions",
    title: "Questions",
    body: (
      <p>
        Want something removed, or need this page in another format? Get in touch through any of the links at the bottom
        of the page. WhereRat is a personal project, and this page is a plain summary, not a formal legal policy.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <InfoPageShell
      rat="look"
      title="Privacy"
      description="What we know about you, which isn’t much, and what we do with it."
      sections={sections}
    />
  );
}
