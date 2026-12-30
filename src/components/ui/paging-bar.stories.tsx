import type { Meta, StoryObj } from "@storybook/react";
import { PagingBar } from "./paging-bar";

const meta: Meta = {
  title: "Components/UI/PagingBar",
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "Previous, the range shown, and Next. The one paging control for every list." } } },
};
export default meta;

type Story = StoryObj;

const base = { pageSize: 24, total: 60, label: "Example pages", hrefFor: (page: number) => `?page=${page}` };

export const FirstPage: Story = { render: () => <PagingBar {...base} page={1} /> };
export const MiddlePage: Story = { render: () => <PagingBar {...base} page={2} /> };
export const LastPage: Story = { render: () => <PagingBar {...base} page={3} /> };
