interface PageMetadata {
  meta: Array<
    { title: string } | { name: string; content: string } | { property: string; content: string }
  >;
}

export function pageHead(title: string, description: string): PageMetadata {
  return {
    meta: [
      { title: `${title} | PRAKOM ATS` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | PRAKOM ATS` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}
