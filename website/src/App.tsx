import { useEffect, useState } from 'react';
import { Button, Glass, Modal, SegmentedControl } from 'glisse';
import { Check, Copy, Download, Maximize2 } from 'lucide-react';
import { useGitHubReleases } from './hooks/useGitHubReleases';

type Tab = 'launcher' | 'clickgui' | 'cosmetics' | 'modules';

const TAB_ORDER: Tab[] = ['launcher', 'clickgui', 'cosmetics', 'modules'];
const CYCLE_MS = 4500;

const VIEWS: Record<Tab, { src: string; label: string; caption: string }> = {
  launcher: {
    src: './screenshots/launcher-home.jpg',
    label: 'Launcher',
    caption: 'Microsoft OAuth & Offline · Quick Folders · Auto-Updater',
  },
  clickgui: {
    src: './screenshots/clickgui-news.jpg',
    label: 'ClickGUI',
    caption: 'Catppuccin Mocha NanoVG overlay · News & Changelog',
  },
  cosmetics: {
    src: './screenshots/clickgui-cosmetics.jpg',
    label: 'Cosmetics',
    caption: '3D Wings, Halo, Bandana · Zylosh Pulse & custom .png capes',
  },
  modules: {
    src: './screenshots/clickgui-modules.jpg',
    label: 'Modules',
    caption: 'Block Info, Block Overlay, Blood Particles & Borderless Fullscreen',
  },
};

const TWEAK = '--tweakClass me.eldodebug.soar.injection.mixin.GlideTweaker';

export function App() {
  const releases = useGitHubReleases();
  const [tab, setTab] = useState<Tab>('launcher');
  const [paused, setPaused] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (paused || lightboxOpen || changelogOpen) return;
    const id = window.setInterval(() => {
      setTab((current) => {
        const nextIndex = (TAB_ORDER.indexOf(current) + 1) % TAB_ORDER.length;
        return TAB_ORDER[nextIndex];
      });
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [paused, lightboxOpen, changelogOpen, tab]);

  function copyTweak() {
    navigator.clipboard?.writeText(TWEAK).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  }

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden' }}>
      {/* Fixed atmospheric backdrop so every Glisse Glass element refracts real depth */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(./hero-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'brightness(0.45) saturate(1.1)',
          transform: 'scale(1.04)',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 980,
          margin: '0 auto',
          padding: '24px 20px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: 48,
        }}
      >
        {/* Top Liquid Glass Bar */}
        <header className="z-enter" style={{ position: 'sticky', top: 16, zIndex: 20 }}>
          <Glass
            variant="regular"
            style={{
              borderRadius: 9999,
              padding: '8px 10px 8px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src="./logo.png"
                alt="ZyloshClient"
                width={22}
                height={22}
                style={{ borderRadius: 6, display: 'block' }}
              />
              <span style={{ fontWeight: 500, fontSize: 15 }}>ZyloshClient</span>
              <button
                type="button"
                onClick={() => setChangelogOpen(true)}
                title="View release notes"
                className="tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  background: 'rgba(205, 214, 244, 0.06)',
                  border: '1px solid rgba(205, 214, 244, 0.1)',
                  borderRadius: 9999,
                  padding: '2px 8px',
                  cursor: 'pointer',
                }}
              >
                {releases.latestVersion}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <a
                href="https://github.com/ZyloshCraft/ZyloshClient"
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <Button variant="glass" size="sm">
                  GitHub
                </Button>
              </a>
              <a href={releases.exeUrl} style={{ textDecoration: 'none' }}>
                <Button
                  variant="filled"
                  size="sm"
                  tint="#B4BEFE"
                  icon={<Download size={14} strokeWidth={1.75} />}
                  style={{ color: '#11111B', fontWeight: 500 }}
                >
                  Download
                </Button>
              </a>
            </div>
          </Glass>
        </header>

        {/* Minimal Hero */}
        <section
          className="z-enter z-delay-1"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            paddingTop: 24,
            gap: 20,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(2.4rem, 6vw, 4rem)',
              fontWeight: 600,
              letterSpacing: '-0.035em',
              lineHeight: 1.05,
            }}
          >
            ZyloshClient
          </h1>

          <p
            style={{
              margin: 0,
              maxWidth: 480,
              fontSize: 17,
              lineHeight: 1.5,
              color: 'var(--text-muted)',
            }}
          >
            Minimalist Minecraft 1.8.9 PvP client &amp; launcher.
            <br />
            260+ FPS, NanoVG ClickGUI, zero telemetry.
          </p>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              marginTop: 4,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <a href={releases.exeUrl} style={{ textDecoration: 'none' }}>
                <Button
                  variant="filled"
                  size="lg"
                  tint="#B4BEFE"
                  icon={<Download size={16} strokeWidth={1.75} />}
                  style={{ color: '#11111B', fontWeight: 500 }}
                >
                  Launcher (.exe)
                </Button>
              </a>
              <a href={releases.jarUrl} style={{ textDecoration: 'none' }}>
                <Button variant="glass" size="lg">
                  Client (.jar)
                </Button>
              </a>
            </div>

            <span
              className="tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-muted)',
              }}
            >
              {releases.exeSizeLabel} · {releases.jarSizeLabel}
            </span>
          </div>
        </section>

        {/* Auto-cycling Liquid Glass Preview */}
        <section
          className="z-enter z-delay-2"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}
        >
          <SegmentedControl
            aria-label="Client views"
            size="md"
            value={tab}
            onValueChange={(v) => setTab(v as Tab)}
            items={TAB_ORDER.map((key) => ({ value: key, label: VIEWS[key].label }))}
          />

          <Glass
            variant="clear"
            style={{
              width: '100%',
              borderRadius: 24,
              padding: 10,
            }}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label={`Open ${VIEWS[tab].label} screenshot fullscreen`}
              onClick={() => setLightboxOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: 14,
                overflow: 'hidden',
                cursor: 'zoom-in',
              }}
            >
              {TAB_ORDER.map((key) => {
                const active = tab === key;
                return (
                  <img
                    key={key}
                    src={VIEWS[key].src}
                    alt={VIEWS[key].label}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: active ? 1 : 0,
                      transform: active ? 'scale(1)' : 'scale(1.025)',
                      filter: active ? 'blur(0px)' : 'blur(6px)',
                      transition:
                        'opacity 480ms var(--ease-apple), transform 520ms var(--ease-apple), filter 480ms var(--ease-apple)',
                      pointerEvents: active ? 'auto' : 'none',
                    }}
                  />
                );
              })}

              {/* Fullscreen hint icon */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  width: 30,
                  height: 30,
                  borderRadius: 9999,
                  background: 'rgba(17, 17, 27, 0.55)',
                  backdropFilter: 'blur(12px)',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--text)',
                  border: '1px solid rgba(205, 214, 244, 0.14)',
                }}
              >
                <Maximize2 size={13} strokeWidth={1.75} />
              </div>

              {/* Subtle auto-advance progress bar */}
              {!paused && !lightboxOpen && !changelogOpen && (
                <div
                  key={tab}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 12,
                    right: 12,
                    bottom: 10,
                    height: 2,
                    borderRadius: 9999,
                    background: 'rgba(205, 214, 244, 0.16)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: '100%',
                      background: 'rgba(205, 214, 244, 0.72)',
                      transformOrigin: 'left center',
                      animation: `z-progress ${CYCLE_MS}ms linear forwards`,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Single-line dynamic caption */}
            <div
              style={{
                padding: '10px 8px 2px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 13,
                color: 'var(--text-muted)',
              }}
            >
              <span style={{ color: 'var(--text)', fontWeight: 500 }}>{VIEWS[tab].label}</span>
              <span>{VIEWS[tab].caption}</span>
            </div>
          </Glass>
        </section>

        {/* 4 Minimal Liquid Glass Highlights */}
        <section
          className="z-enter z-delay-3"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
          }}
        >
          {[
            { title: '260+ FPS', desc: 'VSync off by default' },
            { title: 'NanoVG ClickGUI', desc: 'Catppuccin Mocha UI' },
            { title: '3D Cosmetics', desc: 'Wings, Halo & Capes' },
            { title: 'Offline-First', desc: 'Zero telemetry' },
          ].map((item) => (
            <Glass
              key={item.title}
              variant="regular"
              interactive
              className="z-card-hover"
              style={{
                borderRadius: 18,
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <span style={{ fontSize: 15, fontWeight: 500 }}>{item.title}</span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.desc}</span>
            </Glass>
          ))}
        </section>

        {/* Minimal Liquid Glass .jar Argument */}
        <div className="z-enter z-delay-4">
          <Glass
            variant="regular"
            style={{
              borderRadius: 18,
              padding: '14px 18px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <code
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
                color: 'var(--text-muted)',
                overflowX: 'auto',
                whiteSpace: 'nowrap',
              }}
            >
              {TWEAK}
            </code>
            <Button
              variant="glass"
              size="sm"
              onClick={copyTweak}
              icon={copied ? <Check size={14} /> : <Copy size={14} />}
            >
              {copied ? 'Copied' : 'Copy arg'}
            </Button>
          </Glass>
        </div>

        {/* Minimal Footer */}
        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 12.5,
            color: 'var(--text-muted)',
            paddingTop: 8,
          }}
        >
          <span>ZyloshClient · GPL-3.0</span>
          <span>Based on GlideClient &amp; SoarClient (eldodebug)</span>
        </footer>
      </div>

      {/* Lightbox Modal for Screenshots */}
      <Modal
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        title={VIEWS[tab].label}
        style={{ width: 'min(92vw, 1080px)', maxWidth: 'none' }}
      >
        <Modal.Body>
          <img
            src={VIEWS[tab].src}
            alt={VIEWS[tab].label}
            style={{
              display: 'block',
              width: '100%',
              height: 'auto',
              borderRadius: 12,
            }}
          />
          <p style={{ margin: '12px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>
            {VIEWS[tab].caption}
          </p>
        </Modal.Body>
      </Modal>

      {/* Changelog Modal triggered from version pill */}
      <Modal
        open={changelogOpen}
        onOpenChange={setChangelogOpen}
        title={`ZyloshClient ${releases.latestVersion}`}
        footer={
          <a href={releases.fallbackUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
            <Button variant="glass" size="sm">
              View on GitHub
            </Button>
          </a>
        }
      >
        <Modal.Body>
          {releases.latestDate && (
            <div
              className="tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-muted)',
                marginBottom: 12,
              }}
            >
              Released {releases.latestDate}
            </div>
          )}
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 14,
              lineHeight: 1.55,
              color: 'var(--text)',
            }}
          >
            {releases.latestNotes.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </Modal.Body>
      </Modal>
    </div>
  );
}

export default App;
