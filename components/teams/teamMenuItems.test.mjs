import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MENU_TEAMS } from "./teamMenuItems.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the team menu lists the teams in the Teams page's order", () => {
  const page = read("../../app/(site)/teams/page.tsx");
  const boards = [...page.matchAll(/<(\w+Team)\b[^>]*\/>/g)].map(([, name]) => name);
  assert.equal(boards.length, 8);
  assert.equal(MENU_TEAMS.length, boards.length);

  // Each entry jumps to the heading of the board in the same position.
  MENU_TEAMS.forEach(({ target }, index) => {
    const source = read(`./${boards[index]}.tsx`);
    assert.ok(source.includes(`id="${target}"`), `${boards[index]} has no heading with id ${target}`);
  });
});

test("every team in the menu has an icon", () => {
  const menu = read("./TeamMenu.tsx");
  for (const { key } of MENU_TEAMS) {
    assert.match(menu, new RegExp(`^  ${key}: `, "m"), `No icon for ${key}`);
  }
});
