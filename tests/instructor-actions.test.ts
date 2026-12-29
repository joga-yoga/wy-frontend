import assert from "node:assert/strict";
import test from "node:test";

import { instructorActions } from "../src/components/page-contents/instructor/components/useInstructorActions";

test("owner actions are ignored and only the first visitor action is counted once", async () => {
  const events: string[] = [];
  const track = (name: string) => events.push(name);
  const owner = instructorActions("anna", async () => "anna", track);
  await owner("solo");
  await owner("studio", "school");
  assert.deepEqual(events, []);
  const visitor = instructorActions("anna", async () => "someone-else", track);
  await visitor("studio", "school");
  await visitor("contact");
  await visitor("solo");
  assert.deepEqual(events, [
    "instructor_venue_opened",
    "instructor_first_action",
    "instructor_venue_opened",
  ]);
});
