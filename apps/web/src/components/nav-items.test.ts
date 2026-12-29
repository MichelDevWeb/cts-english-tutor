import { expect, test } from "vitest";
import { tabItems } from "./nav-items";

const item = (label: string, tab?: string, href: string | undefined = `/${label}`) => ({
  label,
  icon: null,
  tab,
  href,
});

test("the tab bar needs More only when an item is left out", () => {
  expect(tabItems([{ items: [item("a", "A"), item("b", "B")] }])).toMatchObject({
    tabs: [{ label: "a" }, { label: "b" }],
    more: false,
  });
  const { tabs, more } = tabItems([{ items: [item("a", "A")] }, { items: [item("b")] }]);
  expect(tabs.map((i) => i.label)).toEqual(["a"]);
  expect(more).toBe(true);
});
