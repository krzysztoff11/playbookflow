import { NextRequest, NextResponse } from "next/server";
import {
  getExperienceAnalytics,
  listPlaybooks,
  toggleStepProgress,
} from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      experienceId?: string;
      playbookId?: string;
      stepId?: string;
      userId?: string;
      completed?: boolean;
    };

    if (
      !body.experienceId ||
      !body.playbookId ||
      !body.stepId ||
      !body.userId ||
      typeof body.completed !== "boolean"
    ) {
      return NextResponse.json(
        { error: "Missing required progress fields" },
        { status: 400 }
      );
    }

    const completedStepIds = await toggleStepProgress({
      experienceId: body.experienceId,
      playbookId: body.playbookId,
      stepId: body.stepId,
      userId: body.userId,
      completed: body.completed,
    });

    const playbooks = await listPlaybooks(body.experienceId);
    const analytics = await getExperienceAnalytics(body.experienceId, playbooks);

    return NextResponse.json({ completedStepIds, analytics });
  } catch (err) {
    console.error("POST /api/progress error:", err);
    return NextResponse.json(
      { error: "Failed to update progress" },
      { status: 500 }
    );
  }
}
