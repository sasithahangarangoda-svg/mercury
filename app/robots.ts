import type { MetadataRoute } from "next";

/** Block all crawlers — preview / staging deploys should not appear in search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: "/",
      },
    ],
  };
}
