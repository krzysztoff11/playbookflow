import PlaybookExperience from "@/components/PlaybookExperience";
import {
  getExperienceAnalytics,
  getUserCompletedSteps,
  listPlaybooks,
} from "@/lib/db";
import { resolveWhopContext } from "@/lib/whop";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ companyId: string }>;
}

export default async function DashboardPage({ params }: PageProps) {
  const { companyId } = await params;
  const experienceId = `company_${companyId}`;
  const ctx = await resolveWhopContext(companyId);
  const playbooks = await listPlaybooks(experienceId);
  const [completedStepIds, analytics] = await Promise.all([
    getUserCompletedSteps(experienceId, ctx.userId),
    getExperienceAnalytics(experienceId, playbooks),
  ]);

  return (
    <PlaybookExperience
      initialData={{
        experienceId,
        userId: ctx.userId,
        accessLevel: "admin",
        isPro: ctx.isPro,
        isDemoMode: ctx.isDemoMode,
        proCheckoutUrl: ctx.proCheckoutUrl,
        playbooks,
        completedStepIds,
        analytics,
      }}
    />
  );
}
