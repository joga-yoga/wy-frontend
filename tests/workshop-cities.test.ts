import assert from "node:assert/strict";

import { cityOptions } from "@/app/(public)/workshops/components/cities";

const available = [{ name: "Opole" }, { name: "Łódź" }, { name: "Chorzów" }, { name: "Gdańsk" }];
const choices = cityOptions(available);
assert.deepEqual(
  choices.map(({ name }) => name),
  ["Gdańsk", "Łódź", "Chorzów", "Opole"],
);

const withFirstCourse = cityOptions([...available, { name: "Bydgoszcz" }]);
assert.deepEqual(
  withFirstCourse.filter(({ Icon }) => Icon).map(({ name }) => name),
  ["Bydgoszcz", "Gdańsk", "Łódź"],
);
assert.deepEqual(cityOptions([]), []);
