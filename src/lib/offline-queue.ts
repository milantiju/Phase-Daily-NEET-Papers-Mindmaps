export interface QueuedAnswerSync {
  questionId: string;
  selectedOptionId: string | null;
  isMarkedReview: boolean;
  isVisited: boolean;
  dwellMsDelta: number;
  clientUpdatedAt: string;
}

const STORAGE_PREFIX = "neet_attempt_queue_v1:";

export function loadQueuedAnswers(attemptId: string): Record<string, QueuedAnswerSync> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${attemptId}`);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, QueuedAnswerSync>;
  } catch {
    return {};
  }
}

export function saveQueuedAnswer(attemptId: string, item: QueuedAnswerSync): void {
  if (typeof window === "undefined") return;
  try {
    const current = loadQueuedAnswers(attemptId);
    const prev = current[item.questionId];
    current[item.questionId] = {
      ...item,
      dwellMsDelta: (prev?.dwellMsDelta ?? 0) + item.dwellMsDelta,
    };
    window.localStorage.setItem(`${STORAGE_PREFIX}${attemptId}`, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearQueuedAnswers(attemptId: string, syncedQuestionIds?: string[]): void {
  if (typeof window === "undefined") return;
  try {
    if (!syncedQuestionIds) {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${attemptId}`);
      return;
    }
    const current = loadQueuedAnswers(attemptId);
    for (const qId of syncedQuestionIds) {
      delete current[qId];
    }
    if (Object.keys(current).length === 0) {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${attemptId}`);
    } else {
      window.localStorage.setItem(`${STORAGE_PREFIX}${attemptId}`, JSON.stringify(current));
    }
  } catch {
    // Ignore storage errors
  }
}
