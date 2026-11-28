export const AUTOMATIC_TOPIC_VERSION: string;

export interface TopicPolicy {
  minPosts: number;
  minCreators: number;
  minUniqueContent: number;
  minConfidence: number;
  snapshotMs: number;
}

export declare const TOPIC_POLICY: TopicPolicy;
export declare const TOPIC_SYNONYMS: Array<[string, string]>;
export declare function normalizeTopicName(value: unknown): string;
export declare function topicLookupKeys(text: string): string[];
export declare function topicFingerprint(text: string): string;
export declare function topicQualifies(
  stats: { posts: number; creators: number; uniqueContent: number; confidence: number },
  policy?: TopicPolicy,
): boolean;
export declare function topicTrendScore(input: {
  posts: number;
  previous: number;
  creators: number;
  engagement: number;
  searches: number;
  ageHours: number;
}): number;
export declare function automaticTopicCandidates(
  input: { text?: string; place?: Record<string, unknown> | null },
  excluded?: readonly string[],
): Array<{ id: string; label: string; normalized: string; curated: number; sensitive: number; confidence: number }>;
