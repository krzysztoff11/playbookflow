import PlaybookExperience from "@/components/PlaybookExperience";
import {
  getExperienceAnalytics,
  getUserCompletedSteps,
  listPlaybooks,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const experienceId = "discover_demo";
  const userId = "discover_visitor";
  const playbooks = await listPlaybooks(experienceId);
  const [completedStepIds, analytics] = await Promise.all([
    getUserCompletedSteps(experienceId, userId),
    getExperienceAnalytics(experienceId, playbooks),
  ]);

  const proProductId =
    process.env.NEXT_PUBLIC_WHOP_PRO_PRODUCT_ID || "prod_6ycf1xboufD7X";

  return (
    <PlaybookExperience
      initialData={{
        experienceId,
        userId,
        accessLevel: "admin",
        isPro: false,
        isDemoMode: true,
        proCheckoutUrl: `https://whop.com/checkout/${proProductId}/`,
        playbooks,
        completedStepIds,
        analytics,
      }}
    />
  );
}
