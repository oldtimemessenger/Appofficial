export interface DiscoveryTopic {
  id: string;
  label: string;
  confidence: number;
  terms?: string[];
  sensitive?: boolean;
}

export interface TopicDefinition {
  id: string;
  label: string;
  terms: string[];
  sensitive?: boolean;
}

export declare const TOPICS: TopicDefinition[];
export declare function normalizeDiscovery(value: unknown): string;
export declare function classifyDiscovery(
  post: { caption?: string; text?: string; sound?: string; location?: string; place?: { label?: string; name?: string } | null; tags?: string[] },
  excluded?: readonly string[],
): DiscoveryTopic[];
export declare function discoveryQueryTokens(query: string): string[];
export declare function discoveryFtsQuery(query: string): string;
export declare function makeDiscoveryDocument(
  input: { text?: string; place?: Record<string, unknown> | null },
  excluded?: readonly string[],
): { body: string; topicText: string; tags: string[]; topics: DiscoveryTopic[] };
export declare function emergingDiscoveryTopics(
  posts: Array<{ id: string; authorId: string; text: string }>,
): Array<{ label: string; postCount: number; creatorCount: number }>;
export declare function correctDiscoveryQuery(
  query: string,
  corpus: Array<{ body?: string; text?: string }>,
): string | null;
export interface RankCandidate {
  id: string;
  authorId: string;
  text: string;
  createdAt: number;
  topics: DiscoveryTopic[];
  searchRank: number;
  likes: number;
  reposts: number;
  comments: number;
}
export declare function rankDiscovery<T extends RankCandidate>(
  items: T[],
  options?: { query?: string; interests?: string[]; now?: number },
): T[];
