import PlaybookExperience from "@/components/PlaybookExperience";
import {
  getExperienceAnalytics,
  getUserCompletedSteps,
  listPlaybooks,
} from "@/lib/db";
import { resolveWhopContext } from "@/lib/whop";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ experienceId: string }>;
}

export default async function ExperiencePage({ params }: PageProps) {
  const { experienceId } = await params;
  const ctx = await resolveWhopContext(experienceId);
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
        accessLevel: ctx.accessLevel,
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
