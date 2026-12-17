import { useEffect, useState } from 'react';

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

export interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string;
  body: string;
  published_at: string;
  html_url: string;
  assets: ReleaseAsset[];
}

export interface ReleasesState {
  loading: boolean;
  latestVersion: string;
  exeUrl: string;
  exeName: string;
  exeSizeLabel: string;
  jarUrl: string;
  jarName: string;
  jarSizeLabel: string;
  fallbackUrl: string;
  latestNotes: string[];
  latestDate: string;
  releases: GitHubRelease[];
}

const FALLBACK_URL = 'https://github.com/ZyloshCraft/ZyloshClient/releases/latest';

const FALLBACK_RELEASES: GitHubRelease[] = [
  {
    id: 107,
    tag_name: 'v1.0.7',
    name: 'ZyloshClient v1.0.7',
    published_at: '2026-04-01T12:00:00Z',
    html_url: FALLBACK_URL,
    assets: [],
    body: [
      '- Fixed screenshot clipboard copy & Windows .exe installer launch on update',
      '- Redesigned Settings page with clean Runtime, Display & Maintenance grouping',
      '- Drag & Drop Resource Pack installer (.zip), delete & Disable All controls',
      '- Screenshots Gallery tab with lightbox preview, clipboard copy & delete',
      '- Console Crash Diagnosis banner with one-click fix suggestions',
    ].join('\n'),
  },
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function parseNotes(body?: string): string[] {
  if (!body) return [];
  return body
    .split('\n')
    .map((line) => line.replace(/^[-*#>\s]+/, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 8);
}

export function useGitHubReleases(): ReleasesState {
  const [state, setState] = useState<ReleasesState>({
    loading: true,
    latestVersion: 'v1.0.7',
    exeUrl: FALLBACK_URL,
    exeName: 'ZyloshClient.Launcher.Setup.1.0.7.exe',
    exeSizeLabel: 'Windows 10/11',
    jarUrl: FALLBACK_URL,
    jarName: 'ZyloshClient-1.0.7.jar',
    jarSizeLabel: 'Java 8',
    fallbackUrl: FALLBACK_URL,
    latestNotes: parseNotes(FALLBACK_RELEASES[0].body),
    latestDate: formatDate(FALLBACK_RELEASES[0].published_at),
    releases: FALLBACK_RELEASES,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [latestRes, listRes] = await Promise.all([
          fetch('https://api.github.com/repos/ZyloshCraft/ZyloshClient/releases/latest'),
          fetch('https://api.github.com/repos/ZyloshCraft/ZyloshClient/releases?per_page=5'),
        ]);

        if (!latestRes.ok) {
          throw new Error(`GitHub API returned ${latestRes.status}`);
        }

        const latest: GitHubRelease = await latestRes.json();
        const list: GitHubRelease[] = listRes.ok ? await listRes.json() : [latest];

        const exeAsset = latest.assets?.find((a) => a.name.toLowerCase().endsWith('.exe'));
        const jarAsset = latest.assets?.find((a) => a.name.toLowerCase().endsWith('.jar'));

        const exeSize = formatBytes(exeAsset?.size);
        const jarSize = formatBytes(jarAsset?.size);
        const notes = parseNotes(latest.body);

        if (!cancelled) {
          setState({
            loading: false,
            latestVersion: latest.tag_name || 'v1.0.7',
            exeUrl: exeAsset?.browser_download_url || latest.html_url || FALLBACK_URL,
            exeName: exeAsset?.name || 'ZyloshClient.Launcher.Setup.exe',
            exeSizeLabel: exeSize ? `${exeSize} · Windows 10/11` : 'Windows 10/11',
            jarUrl: jarAsset?.browser_download_url || latest.html_url || FALLBACK_URL,
            jarName: jarAsset?.name || `ZyloshClient-${latest.tag_name || '1.0.7'}.jar`,
            jarSizeLabel: jarSize ? `${jarSize} · Java 8` : 'Java 8',
            fallbackUrl: latest.html_url || FALLBACK_URL,
            latestNotes: notes.length > 0 ? notes : parseNotes(FALLBACK_RELEASES[0].body),
            latestDate: formatDate(latest.published_at) || state.latestDate,
            releases: Array.isArray(list) && list.length > 0 ? list : FALLBACK_RELEASES,
          });
        }
      } catch {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loading: false }));
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
