import { useState } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const sections = [
  {
    id: "prereqs",
    step: "00",
    title: "Prerequisites",
    sub: "Hardware you'll need before starting",
    items: [
      { text: "Raspberry Pi 4 or Raspberry Pi 5" },
      { text: "Storage medium — choose one:", isParent: true },
      { text: "NVMe SSD (Pi 5 only, via HAT adapter) — recommended", indent: true },
      { text: "USB SSD or USB Flash Drive — works on both Pi 4 & Pi 5", indent: true },
      { text: "Micro SD card — minimum, slowest option", indent: true },
      { text: "NVMe HAT adapter board (only if using NVMe SSD on Pi 5)" },
      { text: "Active cooling fan + compatible case" },
      { text: "27W USB-C Power Supply (Pi 5) or official 15W (Pi 4)" },
      { text: "Ethernet cable — strongly preferred over Wi-Fi for NAS" },
      { text: "A PC or laptop for flashing the OS" },
    ],
    note: "NVMe SSD users on Pi 5 get the best performance. Pi 4 users should use USB SSD or SD card.",
  },
  {
    id: "storage-choice",
    step: "01",
    title: "Choose Your Storage Path",
    sub: "Your workflow depends on the storage medium",
    isBranch: true,
    branches: [
      {
        label: "Micro SD Card",
        icon: "💳",
        desc: "Flash OS to SD card with Raspberry Pi Imager on your PC, then insert into Pi.",
        steps: [
          "Download Raspberry Pi Imager → raspberrypi.com/software",
          "Insert SD card into your PC",
          "Open Imager → Choose Device → Pi 4 or Pi 5",
          "Choose OS → Raspberry Pi OS (64-bit)",
          "Choose Storage → your SD card",
          "Click Edit Settings → configure below, then Write",
        ],
        warn: "SD card is the slowest option. Expect slower file transfers.",
      },
      {
        label: "NVMe / USB SSD",
        icon: "⚡",
        desc: "Flash OS directly to the SSD. No SD card needed — the SSD is both your boot and storage drive.",
        steps: [
          "Connect NVMe SSD via USB adapter, or USB SSD directly to your PC",
          "Download Raspberry Pi Imager → raspberrypi.com/software",
          "Open Imager → Choose Device → Pi 4 or Pi 5",
          "Choose OS → Raspberry Pi OS (64-bit)",
          "Choose Storage → your NVMe / USB SSD",
          "Click Edit Settings → configure below, then Write",
          "Pi 5 + NVMe: after first boot, run the clone step to move from HAT boot",
        ],
        note: "No SD card required. The SSD acts as your single boot + storage drive.",
      },
    ],
  },
  {
    id: "imager-config",
    step: "02",
    title: "Imager — OS Settings",
    sub: "Configure before writing — apply to all storage types",
    items: [
      { text: "Hostname → pi" },
      { text: "Username → your_username    Password → strong_password" },
      { text: "Wi-Fi SSID + password (skip if using Ethernet — preferred)" },
      { text: "Localisation → time zone, keyboard layout, country" },
      { text: "SSH → Enable  ·  Authentication: Use password authentication" },
    ],
    warn: "Double-check the selected drive before clicking Write. Wrong drive = data loss.",
  },
  {
    id: "boot",
    step: "03",
    title: "First Boot",
    sub: "Power on and get into the Pi",
    items: [
      { text: "Eject storage from PC, insert into Raspberry Pi" },
      { text: "Connect Ethernet (recommended) or ensure Wi-Fi details are set" },
      { text: "Connect power — Pi will boot automatically" },
      { text: "Wait ~60 seconds for first-boot setup to complete" },
      { text: "From your PC terminal, connect via SSH:" },
    ],
    code: ["ssh your_username@pi.local"],
    note: "If pi.local doesn't resolve, find the Pi's IP from your router's device list and use that instead.",
  },
  {
    id: "memory",
    step: "04",
    title: "Memory Setting (Pi 5 + NVMe only)",
    sub: "Required for full NVMe performance on Pi 5",
    skipFor: "Pi 4 users and SD card / USB SSD users can skip this step.",
    items: [
      { text: "Run the command below via SSH" },
      { text: "Then reboot the Pi" },
    ],
    code: [
      'echo "kernel=kernel8.img" | sudo tee -a /boot/firmware/config.txt',
      "sudo reboot",
    ],
  },
  {
    id: "clone",
    step: "05",
    title: "Clone SD → NVMe (Pi 5 NVMe path only)",
    sub: "Move OS from SD card to the faster NVMe SSD",
    skipFor: "Skip if you flashed directly to NVMe or USB SSD in Step 01.",
    items: [
      { text: "Install rpi-clone via SSH:" },
      { text: "Find NVMe device name → lsblk  (usually /dev/nvme0n1)" },
      { text: "Run the clone command, confirm prompts" },
      { text: "After clone: sudo shutdown now" },
      { text: "Remove the SD card" },
      { text: "Power Pi back on — now boots from NVMe" },
      { text: "Reconnect via SSH" },
    ],
    code: [
      "curl https://rpi-clone.jeffgeerling.com/ | sudo bash",
      "lsblk",
      "sudo rpi-clone nvme0n1",
    ],
  },
  {
    id: "nextcloud",
    step: "06",
    title: "Install Nextcloud",
    sub: "Self-hosted cloud storage — works like Google Drive",
    items: [
      { text: "Install Nextcloud via snap:" },
      { text: "Create your admin account:" },
      { text: "Trust your local hostname:" },
      { text: "Access locally at → http://pi.local" },
    ],
    code: [
      "sudo snap install nextcloud",
      "sudo nextcloud.manual-install your_username your_password",
      "sudo nextcloud.occ config:system:set trusted_domains 0 --value=pi.local",
    ],
  },
  {
    id: "tailscale",
    step: "07",
    title: "Install Tailscale",
    sub: "Secure VPN tunnel — access your NAS from anywhere",
    items: [
      { text: "Install Tailscale:" },
      { text: "Authenticate — open the URL shown in your terminal:" },
      { text: "After auth, find your MagicDNS name in the Tailscale dashboard" },
      { text: "It looks like → yourdevice.tail1234ab.ts.net" },
    ],
    code: [
      "curl -fsSL https://tailscale.com/install.sh | sh",
      "sudo tailscale up",
    ],
    note: "Dashboard → https://login.tailscale.com/admin/machines",
  },
  {
    id: "final-config",
    step: "08",
    title: "Final Configuration",
    sub: "Connect Nextcloud and Tailscale with HTTPS",
    items: [
      { text: "Trust Tailscale as proxy (run both commands):" },
      { text: "Set your Tailscale MagicDNS as a trusted domain:" },
      { text: "Enable the secure HTTPS tunnel:" },
    ],
    code: [
      "sudo snap run nextcloud.occ config:system:set trusted_proxies 0 --value=127.0.0.1",
      "sudo snap run nextcloud.occ config:system:set overwriteprotocol --value=https",
      'sudo snap run nextcloud.occ config:system:set trusted_domains 1 --value="YOUR-TAILSCALE-DNS-NAME"',
      "sudo tailscale serve --bg --https=443 http://localhost:80",
    ],
    warn: "Replace YOUR-TAILSCALE-DNS-NAME with your actual MagicDNS hostname from Step 07.",
  },
  {
    id: "access",
    step: "09",
    title: "Access from Any Device",
    sub: "Your private cloud is live",
    items: [
      { text: "Browser → https://YOUR-TAILSCALE-DNS-NAME" },
      { text: "Mobile → Install Tailscale app, sign in with same account" },
      { text: "Mobile → Install Nextcloud app, set server to your Tailscale URL" },
      { text: "Enable auto-upload in Nextcloud mobile app for photo backup" },
    ],
    note: "Any device signed into your Tailscale account can reach the NAS securely, worldwide.",
  },
];

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      style={{
        padding: "4px 10px",
        fontSize: 11,
        fontFamily: "'Courier New', monospace",
        fontWeight: 600,
        background: done ? "#333" : "transparent",
        color: done ? "#fff" : "#888",
        border: "1px solid #ccc",
        borderRadius: "4px",
        cursor: "pointer",
        transition: "all 0.2s ease",
        flexShrink: 0,
      }}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function CodeBlock({ lines }) {
  return (
    <div
      className="nas-code"
      style={{
        background: "#1a1a1a",
        borderRadius: "6px",
        padding: "14px 16px",
        margin: "14px 0",
        border: "1px solid #333",
      }}
    >
      {lines.map((line, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: i < lines.length - 1 ? "10px" : "0",
          }}
        >
          <code
            style={{
              fontFamily: "'Courier New', 'Fira Code', monospace",
              fontSize: 13,
              color: "#e0e0e0",
              wordBreak: "break-all",
              lineHeight: 1.5,
            }}
          >
            {line}
          </code>
          <CopyBtn text={line} />
        </div>
      ))}
    </div>
  );
}

function NoteBar({ text, type = "info" }) {
  const styles = {
    info: { bg: "#f5f5f5", border: "#999", color: "#444", icon: "ℹ" },
    warn: { bg: "#fafafa", border: "#555", color: "#222", icon: "⚠" },
    skip: { bg: "#f8f8f8", border: "#bbb", color: "#555", icon: "↷" },
  };
  const s = styles[type];
  return (
    <div
      className={`nas-note nas-note-${type}`}
      style={{
        margin: "14px 0",
        padding: "12px 14px",
        background: s.bg,
        borderLeft: `3px solid ${s.border}`,
        borderRadius: "0 6px 6px 0",
        fontFamily: "'Georgia', serif",
        fontSize: 13,
        color: s.color,
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
        lineHeight: 1.5,
        fontStyle: "italic",
      }}
    >
      <span style={{ fontSize: 14, fontWeight: "bold", flexShrink: 0 }}>{s.icon}</span>
      <span>{text}</span>
    </div>
  );
}

function BranchSection({ branches }) {
  const [active, setActive] = useState(0);
  return (
    <div className="nas-branch" style={{ margin: "20px 0" }}>
      {/* Tab Selectors */}
      <div
        style={{
          display: "flex",
          gap: 6,
          borderBottom: "1px solid #ccc",
          marginBottom: "14px",
        }}
      >
        {branches.map((b, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              fontFamily: "'Georgia', serif",
              fontSize: 13,
              fontWeight: 700,
              background: "transparent",
              color: active === i ? "#000" : "#888",
              border: "none",
              borderBottom: `2px solid ${active === i ? "#000" : "transparent"}`,
              cursor: "pointer",
              transition: "color 0.2s, border-color 0.2s",
            }}
          >
            <span>{b.icon}</span>
            {b.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div
        style={{
          background: "#fafafa",
          border: "1px solid #ddd",
          borderRadius: "6px",
          padding: "16px",
        }}
      >
        <p
          style={{
            fontFamily: "'Georgia', serif",
            fontSize: 14,
            color: "#444",
            marginBottom: "12px",
            lineHeight: 1.6,
            fontStyle: "italic",
          }}
        >
          {branches[active].desc}
        </p>
        <ol
          style={{
            paddingLeft: "20px",
            marginBottom: "12px",
            color: "#333",
            fontFamily: "'Georgia', serif",
            fontSize: 14,
            lineHeight: 1.7,
          }}
        >
          {branches[active].steps.map((s, i) => (
            <li key={i} style={{ marginBottom: "6px" }}>
              {s}
            </li>
          ))}
        </ol>
        {branches[active].warn && <NoteBar text={branches[active].warn} type="warn" />}
        {branches[active].note && <NoteBar text={branches[active].note} type="info" />}
      </div>
    </div>
  );
}

function Section({ section }) {
  const { step, title, sub, items, code, note, warn, skipFor, isBranch, branches } = section;

  return (
    <section className="nas-section" style={{ marginBottom: "40px", position: "relative" }}>
      {/* Header */}
      <div style={{ marginBottom: "12px" }}>
        <h2
          style={{
            fontFamily: "'Georgia', serif",
            fontSize: 20,
            fontWeight: 700,
            color: "#111",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span
            style={{
              background: "#eee",
              color: "#555",
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: 12,
              fontWeight: 800,
              fontFamily: "'Courier New', monospace",
              letterSpacing: 1,
              border: "1px solid #ccc",
            }}
          >
            {step}
          </span>
          {title}
        </h2>
        {sub && (
          <p
            style={{
              fontFamily: "'Georgia', serif",
              fontSize: 14,
              color: "#777",
              marginTop: "6px",
              marginLeft: "46px",
              fontStyle: "italic",
            }}
          >
            {sub}
          </p>
        )}
      </div>

      <div style={{ marginLeft: "46px" }}>
        {skipFor && <NoteBar text={skipFor} type="skip" />}

        {/* Standard Bullet List */}
        {items && (
          <ul
            style={{
              paddingLeft: "18px",
              color: "#333",
              fontFamily: "'Georgia', serif",
              fontSize: 14,
              lineHeight: 1.7,
              marginBottom: "12px",
            }}
          >
            {items.map((item, i) => (
              <li
                key={i}
                style={{
                  marginBottom: "6px",
                  fontWeight: item.isParent ? 700 : 400,
                  marginLeft: item.indent ? "20px" : "0",
                  listStyleType: item.indent ? "circle" : "disc",
                }}
              >
                {item.text}
              </li>
            ))}
          </ul>
        )}

        {/* Branch switcher */}
        {isBranch && branches && <BranchSection branches={branches} />}

        {/* Code block */}
        {code && <CodeBlock lines={code} />}

        {/* Notes & Warnings */}
        {note && <NoteBar text={note} type="info" />}
        {warn && <NoteBar text={warn} type="warn" />}
      </div>
    </section>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function NasGuideNotebook() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background-color: #e8e8e8; }
      `}</style>

      <div
        className="nas-shell"
        style={{
          minHeight: "100vh",
          padding: "48px 16px",
          display: "flex",
          justifyContent: "center",
          fontFamily: "'Georgia', serif",
        }}
      >
        <div
          className="nas-paper"
          style={{
            width: "100%",
            maxWidth: 720,
            background: "#fff",
            borderRadius: 4,
            boxShadow: "0 12px 40px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Spiral binding holes */}
          <div
            style={{
              position: "absolute",
              left: 12,
              top: 0,
              bottom: 0,
              width: 28,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-around",
              padding: "24px 0",
              zIndex: 2,
            }}
          >
            {Array.from({ length: 14 }).map((_, i) => (
              <div
                key={i}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: "#222",
                  border: "2px solid #bbb",
                  margin: "8px 0",
                }}
              />
            ))}
          </div>

          {/* Red margin line */}
          <div
            style={{
              position: "absolute",
              left: 52,
              top: 0,
              bottom: 0,
              width: 1,
              background: "#d4a5a5",
              opacity: 0.5,
              zIndex: 1,
            }}
          />

          {/* Lined paper background */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #e8e4dc 31px, #e8e4dc 32px)",
              backgroundAttachment: "local",
              pointerEvents: "none",
              zIndex: 0,
            }}
          />

          {/* Content */}
          <div className="nas-content" style={{ position: "relative", zIndex: 1, padding: "40px 32px 40px 64px" }}>
            {/* ── Header ── */}
            <header className="nas-header"
              style={{
                borderBottom: "2px solid #ccc",
                paddingBottom: "24px",
                marginBottom: "32px",
              }}
            >
              <div
                style={{
                  fontFamily: "'Courier New', monospace",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: "#888",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                Network Attached Storage · Build Guide
              </div>
              <h1
                style={{
                  fontFamily: "'Georgia', serif",
                  fontSize: 36,
                  fontWeight: 700,
                  color: "#111",
                  lineHeight: 1.15,
                  marginBottom: 12,
                  letterSpacing: "-0.5px",
                }}
              >
                Build a Private Cloud NAS
              </h1>
              <p
                style={{
                  fontFamily: "'Georgia', serif",
                  fontSize: 15,
                  color: "#666",
                  lineHeight: 1.6,
                  marginBottom: 20,
                  fontStyle: "italic",
                }}
              >
                A complete guide to configuring your own cloud storage using a Raspberry Pi, Nextcloud, and Tailscale for secure, worldwide access.
              </p>

              {/* Tag pills */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["Raspberry Pi 4 / 5", "NVMe & SSD", "Nextcloud", "Tailscale HTTPS"].map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 11,
                      fontWeight: 600,
                      color: "#555",
                      background: "#f0f0f0",
                      borderRadius: "4px",
                      padding: "4px 10px",
                      border: "1px solid #ddd",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </header>

            {/* ── Content Sections ── */}
            <article className="nas-article">
              {sections.map((s) => (
                <Section key={s.id} section={s} />
              ))}
            </article>

            {/* ── Footer ── */}
            <footer className="nas-footer"
              style={{
                paddingTop: "24px",
                marginTop: "40px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "2px solid #ccc",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {["raspberrypi.com", "nextcloud.com", "tailscale.com"].map((link) => (
                  <a
                    key={link}
                    href={`https://${link}`}
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 12,
                      color: "#999",
                      textDecoration: "none",
                    }}
                  >
                    {link}
                  </a>
                ))}
              </div>
            </footer>
          </div>
        </div>
      </div>
    </>
  );
}