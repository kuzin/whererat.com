import type { Meta, StoryObj } from "@storybook/react";
import { InfoPageShell } from "./info-page";

const meta: Meta<typeof InfoPageShell> = {
  title: "Components/Layout/InfoPage",
  component: InfoPageShell,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The static text pages (About, Guidelines, Privacy): the shared page header, then one column of sections, with section links beside it on wide screens.",
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof InfoPageShell>;

export const FullPage: Story = {
  args: {
    title: "About",
    description: "A spoiler-aware catalog of rat appearances in film and TV.",
    sections: [
      { id: "how", title: "How it works", body: <p>Open a title and see every rat sighting with a timestamp.</p> },
      { id: "images", title: "Screenshots", body: <ul><li>Attach up to five images.</li><li>JPEG, PNG, WebP or GIF.</li></ul> },
    ],
  },
};
