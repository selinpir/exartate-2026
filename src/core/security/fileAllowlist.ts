const singleFiles = {
  'data/like.js': 'like',
  'data/follower.js': 'follower',
  'data/following.js': 'following',
  'data/block.js': 'block',
  'data/mute.js': 'mute',
} as const;
export type Category =
  'tweets' | (typeof singleFiles)[keyof typeof singleFiles];
export interface Source {
  category: Category;
  part: number;
}
export function identifyFile(path: string): Source | null {
  if (Object.hasOwn(singleFiles, path)) {
    return { category: singleFiles[path as keyof typeof singleFiles], part: 0 };
  }
  const match = /^data\/tweets(?:-part([1-9][0-9]{0,5}))?\.js$/u.exec(path);
  return match ? { category: 'tweets', part: Number(match[1] ?? 0) } : null;
}
