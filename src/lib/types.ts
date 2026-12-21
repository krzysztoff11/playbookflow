export interface PlaybookStep {
  id: string;
  phase: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  resourceUrl?: string;
  resourceLabel?: string;
  required: boolean;
  orderIndex: number;
}

export interface Playbook {
  id: string;
  experienceId: string;
  title: string;
  subtitle: string;
  category: string;
  sequentialLock: boolean;
  steps: PlaybookStep[];
  createdAt: string;
  updatedAt: string;
}

export interface StepAnalytics {
  stepId: string;
  title: string;
  phase: string;
  completedCount: number;
  completionRate: number; // 0..100
}

export interface PlaybookAnalytics {
  playbookId: string;
  activeMembers: number;
  completedAllCount: number;
  avgCompletionRate: number;
  biggestDropoffStep?: {
    stepId: string;
    title: string;
    completionRate: number;
  };
  steps: StepAnalytics[];
}

export interface ExperienceBootstrap {
  experienceId: string;
  userId: string;
  accessLevel: "admin" | "customer";
  isPro: boolean;
  isDemoMode: boolean;
  proCheckoutUrl: string;
  playbooks: Playbook[];
  completedStepIds: string[];
  analytics: Record<string, PlaybookAnalytics>;
}
