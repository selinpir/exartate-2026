import { fail } from '../../features/archive/archiveErrors';

export class PathRegistry {
  private files = new Set<string>();
  private directories = new Set<string>();
  private explicit = new Set<string>();

  register(path: string) {
    const canonical = path.normalize('NFKC').toLowerCase();
    const directory = path.endsWith('/');
    const key = directory ? canonical.slice(0, -1) : canonical;
    const parts = key.split('/');
    if (
      path.length > 1024 ||
      parts.length > 16 ||
      /[\\:]|\p{Cc}/u.test(canonical) ||
      parts.some((p) => !p || p === '..' || p === '.') ||
      canonical.split('/').length !== path.split('/').length
    )
      fail('INVALID_ENTRY_PATH');
    if (this.explicit.has(key) || (!directory && this.directories.has(key)))
      fail('DUPLICATE_ENTRY');
    let parent = '';
    for (const part of parts.slice(0, -1)) {
      parent = parent ? parent + '/' + part : part;
      if (this.files.has(parent)) fail('DUPLICATE_ENTRY');
      this.directories.add(parent);
    }
    this.explicit.add(key);
    (directory ? this.directories : this.files).add(key);
  }
}
