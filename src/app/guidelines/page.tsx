import type { Metadata } from "next";
import { InfoPageShell, type InfoPageSection } from "@/components/layout/info-page";

export const metadata: Metadata = {
  title: "Submission Guidelines",
  description:
    "Read WhereRat submission guidelines for valid sightings, spoilers, moderation, accessibility, and sources.",
  alternates: {
    canonical: "/guidelines",
  },
};

const COUNTS = ["Live, dead or animated rodents", "Quick cameos", "Any rodent you can really see on screen"];
const DOES_NOT_COUNT = ["Posters and background decorations", "Stuffed animals", "Metaphorical rats"];

const sections: InfoPageSection[] = [
  {
    id: "include",
    title: "What to include",
    body: (
      <>
        <ul>
          <li>The movie or show, picked from the search so it matches an IMDb title</li>
          <li>A title for the sighting, and a short description</li>
          <li>Roughly how far in it happens, as a percentage</li>
          <li>About how many rodents there are</li>
          <li>Your display name</li>
        </ul>
        <p>
          Email is optional. Descriptions can use Markdown for bold, italics, lists and links, and the form has a
          preview.
        </p>
      </>
    ),
  },
  {
    id: "spoilers",
    title: "Spoilers",
    body: (
      <p>
        Mark it as a spoiler if the rodent turns up in a big reveal, a character&rsquo;s death, the ending, or a joke
        that only works as a surprise. <strong>When in doubt, mark it.</strong> Readers can always choose to look.
      </p>
    ),
  },
  {
    id: "descriptions",
    title: "Good descriptions",
    body: (
      <p>
        Say what is happening on screen, so it&rsquo;s useful to people who are blind or have low vision.
        &ldquo;The rodent in the bottom left&rdquo; needs more context, and &ldquo;rat scene&rdquo; isn&rsquo;t much of
        a title. Write from your own viewing, and note any other source you used.
      </p>
    ),
  },
  {
    id: "images",
    title: "Images",
    body: (
      <p>
        Use your own screenshots: a clean frame grab from your own copy is fine. Please don&rsquo;t upload promotional
        stills, watermarked press images or clips.
      </p>
    ),
  },
  {
    id: "kind",
    title: "Be kind",
    body: (
      <p>
        WhereRat is for everyone who loves film and rodents. No hate speech, slurs, harassment, or anything that
        demeans a person or group for their race, gender, sexuality, religion, disability or any other characteristic.
        That goes for display names too.
      </p>
    ),
  },
  {
    id: "moderation",
    title: "What happens next",
    body: (
      <>
        <p>
          A moderator reviews every submission before it goes live, and may lightly edit it for clarity, formatting or
          accuracy. We turn down submissions with:
        </p>
        <ul>
          <li>No rodent on screen</li>
          <li>A sighting that&rsquo;s already in the catalog</li>
          <li>Hateful, spammy or promotional content</li>
          <li>A description that&rsquo;s one word or doesn&rsquo;t make sense</li>
          <li>Watermarked or press-kit images</li>
        </ul>
        <p>It&rsquo;s never personal. Fix it up and send it again.</p>
      </>
    ),
  },
];

function Verdict({ title, items, good }: { title: string; items: string[]; good?: boolean }) {
  return (
    <div className="p-5 sm:p-6">
      <h2 className="wr-title-card text-stone-950 dark:text-stone-50">{title}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-stone-700 dark:text-stone-300">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`mt-1 h-4 w-4 shrink-0 ${good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}
            >
              {good ? <path d="m5 13 4 4L19 7" /> : <path d="M6 6l12 12M18 6 6 18" />}
            </svg>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function GuidelinesPage() {
  return (
    <InfoPageShell
      rat="sniff"
      title="Guidelines"
      description="What counts, what to send, and what happens after you hit submit."
      lead={
        <div className="wr-card grid divide-y divide-[var(--wr-divider)] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <Verdict title="Counts" items={COUNTS} good />
          <Verdict title="Doesn’t count" items={DOES_NOT_COUNT} />
        </div>
      }
      sections={sections}
    />
  );
}
