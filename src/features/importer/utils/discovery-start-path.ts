export function discoveryStartPath(input: string) {
  return "/imports/search?" + new URLSearchParams({ input }).toString();
}

export function discoveryResultsPath(jobId: number, input: string) {
  return "/products?" + new URLSearchParams({
    search_job: String(jobId), search_input: input,
  }).toString();
}
