import type { Meta, StoryObj } from "@storybook/react";
import { OTHER_RODENT_ID, RODENT_TYPE_OPTIONS } from "@/lib/whererat";
import { RodentTypeIcon } from "./rodent-type-icon";

const meta: Meta<typeof RodentTypeIcon> = {
  title: "Components/UI/RodentTypeIcon",
  component: RodentTypeIcon,
  tags: ["autodocs"],
  args: { type: "rat", size: 32 },
  argTypes: {
    type: { control: "select", options: [...RODENT_TYPE_OPTIONS.map((option) => option.id), OTHER_RODENT_ID] },
  },
  parameters: {
    docs: {
      description: {
        component: "One silhouette per rodent type, in the style of the logo rat. Takes the surrounding text color.",
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof RodentTypeIcon>;

export const Default: Story = {};

export const AllTypes: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6 text-stone-700 dark:text-stone-200">
      {[...RODENT_TYPE_OPTIONS, { id: OTHER_RODENT_ID, label: "Other" }].map(({ id, label }) => (
        <div key={id} className="flex flex-col items-center gap-1.5">
          <RodentTypeIcon type={id} size={40} />
          <span className="text-xs">{label}</span>
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-end gap-4 text-stone-700 dark:text-stone-200">
      {[16, 24, 32, 48, 64].map((size) => (
        <div key={size} className="flex flex-col items-center gap-1.5">
          <RodentTypeIcon type="rat" size={size} />
          <span className="text-xs">{size}px</span>
        </div>
      ))}
    </div>
  ),
};
