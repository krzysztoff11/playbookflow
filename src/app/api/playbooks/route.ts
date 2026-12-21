import { NextRequest, NextResponse } from "next/server";
import {
  deletePlaybook,
  getExperienceAnalytics,
  listPlaybooks,
  savePlaybook,
} from "@/lib/db";
import type { Playbook } from "@/lib/types";

export async function GET(req: NextRequest) {
  const experienceId = req.nextUrl.searchParams.get("experienceId");
  if (!experienceId) {
    return NextResponse.json(
      { error: "experienceId is required" },
      { status: 400 }
    );
  }
  const playbooks = await listPlaybooks(experienceId);
  const analytics = await getExperienceAnalytics(experienceId, playbooks);
  return NextResponse.json({ playbooks, analytics });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      experienceId?: string;
      playbook?: Playbook;
    };
    if (!body.experienceId || !body.playbook?.id || !body.playbook?.title) {
      return NextResponse.json(
        { error: "experienceId and playbook with id & title are required" },
        { status: 400 }
      );
    }

    await savePlaybook({
      ...body.playbook,
      experienceId: body.experienceId,
    });

    const playbooks = await listPlaybooks(body.experienceId);
    const analytics = await getExperienceAnalytics(body.experienceId, playbooks);
    return NextResponse.json({ playbooks, analytics });
  } catch (err) {
    console.error("POST /api/playbooks error:", err);
    return NextResponse.json(
      { error: "Failed to save playbook" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const experienceId = req.nextUrl.searchParams.get("experienceId");
  const playbookId = req.nextUrl.searchParams.get("playbookId");
  if (!experienceId || !playbookId) {
    return NextResponse.json(
      { error: "experienceId and playbookId are required" },
      { status: 400 }
    );
  }
  await deletePlaybook(experienceId, playbookId);
  const playbooks = await listPlaybooks(experienceId);
  const analytics = await getExperienceAnalytics(experienceId, playbooks);
  return NextResponse.json({ playbooks, analytics });
}
