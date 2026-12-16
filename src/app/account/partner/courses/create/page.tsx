"use client";

import { useState } from "react";

import { OfferCreationPanel } from "../../components/OfferCreationPanel";
import { CourseForm } from "../[courseId]/edit/CourseForm";
import { emptyCourseFormValues, formValuesFromDraft } from "../[courseId]/edit/courseFormModel";
import type { CourseDraft, CourseFormValues } from "../[courseId]/edit/types";

export default function CreateCoursePage() {
  const [values, setValues] = useState<CourseFormValues | null>(null);
  if (values) return <CourseForm routeId="create" initialValues={values} />;

  return (
    <OfferCreationPanel<CourseDraft>
      kind="course"
      onManual={() => setValues(emptyCourseFormValues)}
      onGenerated={(draft) => setValues(formValuesFromDraft(draft))}
    />
  );
}
