import { createFileRoute } from "@tanstack/react-router";
import { PublicJobPage } from "@/components/ats/public-job";
import { publicJobOptions } from "@/lib/ats/job.functions";

export const Route = createFileRoute("/apply/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(publicJobOptions(params.slug)),
  head: ({ loaderData }) => {
    const title = loaderData?.job_title ?? "Job availability";
    const description = loaderData === null || loaderData === undefined
      ? "Check whether this PRAKOM position is currently accepting applications."
      : `View the ${loaderData.job_title} position at PRAKOM in ${loaderData.location ?? "Kondapur"}.`;
    return {
      meta: [
        { title: `${title} | PRAKOM Careers` },
        { name: "description", content: description },
        { property: "og:title", content: `${title} | PRAKOM Careers` },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: PublicJobRoute,
});

function PublicJobRoute() {
  const { slug } = Route.useParams();
  return <PublicJobPage slug={slug} />;
}
