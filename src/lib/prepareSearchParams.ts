export const prepareSearchParams = (params: URLSearchParams) => {
  // The catalogue API compares timestamps. Include the whole last calendar day.
  const end = params.get("start_date_to");
  if (end && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
    params.set("start_date_to", `${end}T23:59:59.999999Z`);
  }
  if (!params.has("limit")) {
    params.append("limit", "10");
  }
  if (!params.has("skip")) {
    params.append("skip", "0");
  }
  if (!params.has("sortBy")) {
    params.append("sortBy", "published_at");
    params.append("sortOrder", "desc");
  }
  return params;
};
