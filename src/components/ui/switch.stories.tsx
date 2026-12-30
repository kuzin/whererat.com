import type { Meta, StoryObj } from "@storybook/react";
import { SwitchFilter, SwitchRow } from "./switch";

const meta: Meta = {
  title: "Components/UI/Switch",
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "On/off control: SwitchRow for form settings, SwitchFilter for filtering a list." } } },
};
export default meta;

type Story = StoryObj;

export const Row: Story = {
  render: () => <SwitchRow label="Contains spoilers" hint="Hides the details until the viewer opts in." defaultChecked />,
};

export const Filter: Story = {
  render: () => <SwitchFilter label="Show spoilers" count={3} />,
};
