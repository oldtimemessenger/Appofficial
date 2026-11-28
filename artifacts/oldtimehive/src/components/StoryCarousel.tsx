import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export interface StoryCarouselItem {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarBg: string;
  caption: string;
  timestamp: string;
  seen?: boolean;
  online?: boolean;
}

const DEFAULT_STORIES: StoryCarouselItem[] = [
  {
    id: 'st-1',
    name: 'Cynthia',
    handle: 'cynthia98',
    initials: 'CV',
    avatarBg: 'bg-[#fef0f3] text-[#fe2c55]',
    caption: 'Morning studio check-in before rehearsals.',
    timestamp: '2h ago',
    online: true,
  },
  {
    id: 'st-2',
    name: 'Jeff',
    handle: 'jeffsardou',
    initials: 'JS',
    avatarBg: 'bg-[#ecfdf5] text-[#059669]',
    caption: 'Post-run market spread with the crew.',
    timestamp: '3h ago',
    online: true,
  },
  {
    id: 'st-3',
    name: 'Sephorah',
    handle: 'sephorah',
    initials: 'SJ',
    avatarBg: 'bg-[#e8f1ff] text-[#0066ff]',
    caption: 'Blue hour in the courtyard.',
    timestamp: '5h ago',
    online: false,
  },
  {
    id: 'st-4',
    name: 'Meme',
    handle: 'memezar',
    initials: 'MZ',
    avatarBg: 'bg-[#fef9e7] text-[#b45309]',
    caption: 'Studio corner reset for the weekend.',
    timestamp: '6h ago',
    online: true,
  },
  {
    id: 'st-5',
    name: 'Wink',
    handle: 'winkwinkmedia',
    initials: 'WM',
    avatarBg: 'bg-[#f3e8ff] text-[#7c3aed]',
    caption: '35mm contact sheet fresh from the lab.',
    timestamp: '9h ago',
    online: false,
  },
];

export interface StoryCarouselProps {
  stories?: StoryCarouselItem[];
  onCreateStory?: () => void;
}

export function StoryCarousel({
  stories = DEFAULT_STORIES,
  onCreateStory,
}: StoryCarouselProps) {
  const [items, setItems] = useState<StoryCarouselItem[]>(stories);
  const [activeStory, setActiveStory] = useState<StoryCarouselItem | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [newStoryCaption, setNewStoryCaption] = useState('');

  const handleOpenStory = (story: StoryCarouselItem) => {
    setItems((prev) =>
      prev.map((item) => (item.id === story.id ? { ...item, seen: true } : item))
    );
    setActiveStory(story);
  };

  const handleOpenCreate = () => {
    onCreateStory?.();
    setIsComposerOpen(true);
  };

  const handlePublishStory = () => {
    const text = newStoryCaption.trim();
    if (!text) return;
    const created: StoryCarouselItem = {
      id: `st-${Date.now()}`,
      name: 'Your story',
      handle: 'kiki',
      initials: 'KR',
      avatarBg: 'bg-[#111318] text-white',
      caption: text,
      timestamp: 'Just now',
      seen: false,
    };
    setItems((prev) => [created, ...prev.filter((item) => item.handle !== 'kiki')]);
    setNewStoryCaption('');
    setIsComposerOpen(false);
  };

  const ownStory = items.find((item) => item.handle === 'kiki');
  const friendStories = items.filter((item) => item.handle !== 'kiki');

  return (
    <>
      <section
        aria-label="Stories"
        className="overflow-hidden rounded-[20px] border border-black/[0.06] bg-white px-3 py-3 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
      >
        <div
          role="list"
          className="flex items-start gap-3.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {/* Your Story + Create New Story Plus Button */}
          <div role="listitem" className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <div className="relative h-[64px] w-[64px]">
              <button
                type="button"
                onClick={() => (ownStory ? handleOpenStory(ownStory) : handleOpenCreate())}
                aria-label={ownStory ? 'View your story' : 'Add to your story'}
                className="grid h-full w-full place-items-center rounded-full p-[3px] transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                style={{
                  background: ownStory
                    ? 'conic-gradient(from -32deg, #f04456 0deg, #ff9b42 72deg, #f4ce49 135deg, #54c77e 205deg, #38a9c6 260deg, #a64dc5 315deg, #f04456 360deg)'
                    : 'linear-gradient(145deg, #dfe3ec 0%, #cfd5e2 100%)',
                }}
              >
                <span className="flex h-full w-full items-center justify-center rounded-full border-[2.5px] border-white bg-[#111318] text-sm font-bold text-white">
                  KR
                </span>
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleOpenCreate();
                }}
                aria-label="Create new story"
                title="Create new story"
                className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border-[2.5px] border-white bg-gradient-to-b from-[#168bff] to-[#007aff] text-white shadow-[0_2px_6px_rgba(0,122,255,0.34)] transition-transform duration-150 hover:scale-105 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
              </button>
            </div>
            <span className="w-full truncate text-center text-[11.5px] font-semibold tracking-[-0.01em] text-[#5d6472]">
              Your story
            </span>
          </div>

          {/* Creator Story Rings */}
          {friendStories.map((story) => (
            <div
              key={story.id}
              role="listitem"
              className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
            >
              <div className="relative h-[64px] w-[64px]">
                <button
                  type="button"
                  onClick={() => handleOpenStory(story)}
                  aria-label={`Open ${story.name}'s story${story.online ? ' (active now)' : ''}`}
                  className="grid h-full w-full place-items-center rounded-full p-[3px] transition-transform duration-150 hover:brightness-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                  style={{
                    background: story.seen
                      ? '#d7dce5'
                      : 'conic-gradient(from -32deg, #f04456 0deg, #ff9b42 72deg, #f4ce49 135deg, #54c77e 205deg, #38a9c6 260deg, #a64dc5 315deg, #f04456 360deg)',
                  }}
                >
                  <span
                    className={`flex h-full w-full items-center justify-center rounded-full border-[2.5px] border-white text-sm font-bold ${story.avatarBg}`}
                  >
                    {story.initials}
                  </span>
                </button>
                {story.online && (
                  <span
                    aria-hidden="true"
                    title="Active now"
                    className="pointer-events-none absolute right-0.5 bottom-0.5 h-3 w-3 rounded-full border-[2.25px] border-white bg-[#34c759] shadow-[0_1px_3px_rgba(52,199,89,0.36)]"
                  />
                )}
              </div>
              <span className="w-full truncate text-center text-[11.5px] font-medium tracking-[-0.01em] text-[#111318]">
                {story.name}
              </span>
            </div>
          ))}
        </div>
      </section>

      {activeStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[4px]"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveStory(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`${activeStory.name}'s story`}
            className="w-full max-w-sm overflow-hidden rounded-[26px] border border-black/[0.06] bg-white p-5 text-[#111318] shadow-[0_24px_60px_rgba(10,14,24,0.22)]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="relative h-10 w-10">
                  <span
                    className={`flex h-full w-full items-center justify-center rounded-full text-xs font-bold ${activeStory.avatarBg}`}
                  >
                    {activeStory.initials}
                  </span>
                  {activeStory.online && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#34c759]"
                    />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111318]">{activeStory.name}</p>
                  <p className="text-xs text-[#6c727f]">
                    @{activeStory.handle} · {activeStory.online ? 'Active now' : activeStory.timestamp}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eff1f6] text-[#242833] hover:bg-[#e4e7f0]"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
            <p className="mt-4 rounded-2xl bg-[#f4f5f9] p-4 text-sm leading-relaxed text-[#1c2029]">
              {activeStory.caption}
            </p>
          </section>
        </div>
      )}

      {isComposerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[4px] sm:items-center sm:p-4"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsComposerOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Create new story"
            className="w-full max-w-md rounded-t-[28px] border border-black/[0.06] bg-white p-5 text-[#111318] shadow-[0_-14px_44px_rgba(10,14,24,0.2)] sm:rounded-[28px]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold tracking-[-0.02em]">New story</h2>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                aria-label="Close new story composer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eff1f6] text-[#242833] hover:bg-[#e4e7f0]"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
            <textarea
              rows={3}
              value={newStoryCaption}
              onChange={(event) => setNewStoryCaption(event.target.value)}
              placeholder="Share a quick moment to your story…"
              aria-label="Story caption"
              className="mt-3 w-full resize-none rounded-2xl border border-black/[0.08] bg-[#f2f4f8] px-3.5 py-3 text-sm text-[#111318] placeholder:text-[#7c828f] focus:border-[#007aff] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#007aff]/15"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="min-h-10 rounded-full bg-[#eff1f6] px-4 text-sm font-semibold text-[#343944] hover:bg-[#e5e8f0]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePublishStory}
                disabled={!newStoryCaption.trim()}
                className="min-h-10 rounded-full bg-[#007aff] px-5 text-sm font-semibold text-white shadow-[0_3px_10px_rgba(0,122,255,0.28)] transition-all hover:bg-[#0066ff] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#cbd2df] disabled:shadow-none"
              >
                Share story
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default StoryCarousel;
