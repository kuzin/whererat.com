import type { Meta, StoryObj } from "@storybook/react";
import { MovieSightingsSortControl } from "./movie-sightings-toolbar";

const meta: Meta = {
  title: "Components/Movie/SightingsToolbar",
  parameters: {
    docs: {
      description: {
        component:
          "Sort control (select dropdown) for the sightings list on a movie page.",
      },
    },
  },
};
export default meta;

type Story = StoryObj;

export const SortControl: Story = {
  render: () => (
    <MovieSightingsSortControl
      moviePath="/movies/ratatouille"
      sort="newest"
      isSeries={false}
    />
  ),
};

export const SortControlSeries: Story = {
  render: () => (
    <MovieSightingsSortControl
      moviePath="/movies/stranger-things"
      sort="episode"
      isSeries={true}
    />
  ),
};
