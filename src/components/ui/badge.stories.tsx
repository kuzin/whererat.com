import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge";

const meta: Meta = {
  title: "Components/UI/Badge",
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "Short label for a state or fact. Amber needs attention, red is a warning, green is approved." } } },
};
export default meta;

type Story = StoryObj;

export const Tones: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge>2 images</Badge>
      <Badge tone="amber">No images</Badge>
      <Badge tone="red">Spoiler</Badge>
      <Badge tone="green">Approved</Badge>
    </div>
  ),
};
