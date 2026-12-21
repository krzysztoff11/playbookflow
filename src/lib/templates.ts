import type { PlaybookStep } from "./types";

export interface PlaybookTemplate {
  key: string;
  title: string;
  subtitle: string;
  category: string;
  sequentialLock: boolean;
  steps: Omit<PlaybookStep, "id" | "orderIndex">[];
}

export const BUILTIN_TEMPLATES: PlaybookTemplate[] = [
  {
    key: "member-7day-onboarding",
    title: "7-Day New Member Quickstart",
    subtitle: "Turn new members into active, retained advocates in their first week.",
    category: "Onboarding",
    sequentialLock: false,
    steps: [
      {
        phase: "Phase 1: Day 1 Setup",
        title: "Watch the 3-minute Welcome Orientation",
        description: "Learn how this community works, where to ask questions, and how to get your first win within 48 hours.",
        estimatedMinutes: 3,
        resourceUrl: "https://whop.com",
        resourceLabel: "Open Welcome Guide",
        required: true,
      },
      {
        phase: "Phase 1: Day 1 Setup",
        title: "Post your 2-line goal in the #introductions channel",
        description: "Share your current baseline and the #1 outcome you want in the next 30 days so the team can point you to the right resources.",
        estimatedMinutes: 5,
        required: true,
      },
      {
        phase: "Phase 1: Day 1 Setup",
        title: "Bookmark the Weekly Office Hours calendar",
        description: "Add our live Q&A sessions to your calendar so you never miss hot-seat reviews.",
        estimatedMinutes: 2,
        required: false,
      },
      {
        phase: "Phase 2: First Quick Win",
        title: "Complete the Baseline Audit worksheet",
        description: "Score your current setup across 5 core pillars to identify your highest-leverage bottleneck.",
        estimatedMinutes: 15,
        required: true,
      },
      {
        phase: "Phase 2: First Quick Win",
        title: "Ship Milestone #1 and share proof",
        description: "Execute the core Day-3 action item and drop a screenshot in the wins channel for feedback.",
        estimatedMinutes: 25,
        required: true,
      },
      {
        phase: "Phase 3: Momentum & Habit",
        title: "Lock in your weekly accountability rhythm",
        description: "Pick your fixed 60-minute weekly implementation block and commit to your first Friday check-in.",
        estimatedMinutes: 10,
        required: true,
      },
    ],
  },
  {
    key: "agency-client-kickoff",
    title: "Agency Client Kickoff SOP",
    subtitle: "Standardized zero-friction onboarding for retainer clients.",
    category: "Agency Operations",
    sequentialLock: true,
    steps: [
      {
        phase: "Phase 1: Access & Assets",
        title: "Submit Brand Kit & Visual Guidelines",
        description: "Upload logos, typography, color codes, and approved product screenshots.",
        estimatedMinutes: 10,
        required: true,
      },
      {
        phase: "Phase 1: Access & Assets",
        title: "Grant Analytics & Ad Account Permissions",
        description: "Add our agency Business Manager ID as partner so we can run the technical audit.",
        estimatedMinutes: 8,
        required: true,
      },
      {
        phase: "Phase 2: Strategy Alignment",
        title: "Approve the 30-Day Execution Roadmap",
        description: "Review deliverables, KPIs, and target launch dates before production starts.",
        estimatedMinutes: 15,
        required: true,
      },
      {
        phase: "Phase 3: Launch Readiness",
        title: "Sign off on QA Checklist & Go Live",
        description: "Confirm tracking pixels, landing page copy, and conversion events are verified.",
        estimatedMinutes: 12,
        required: true,
      },
    ],
  },
  {
    key: "product-launch-sprint",
    title: "Digital Product Launch Checklist",
    subtitle: "From offer validation to launch-week conversions without missing a detail.",
    category: "Launch",
    sequentialLock: false,
    steps: [
      {
        phase: "Phase 1: Pre-Launch",
        title: "Finalize offer positioning & pricing tiers",
        description: "Define core promise, target outcome, guarantee, and Free vs Pro feature split.",
        estimatedMinutes: 20,
        required: true,
      },
      {
        phase: "Phase 1: Pre-Launch",
        title: "Test checkout & webhook delivery end-to-end",
        description: "Run a test checkout and confirm instant access provisioning and confirmation emails.",
        estimatedMinutes: 15,
        required: true,
      },
      {
        phase: "Phase 2: Distribution",
        title: "Publish launch thread + demo walkthrough",
        description: "Record a 90-second screen demo showing the 'aha!' moment and publish across core channels.",
        estimatedMinutes: 30,
        required: true,
      },
      {
        phase: "Phase 2: Distribution",
        title: "Collect first 3 member wins & testimonials",
        description: "Follow up with early adopters 72 hours after onboarding to capture specific results.",
        estimatedMinutes: 15,
        required: false,
      },
    ],
  },
];
