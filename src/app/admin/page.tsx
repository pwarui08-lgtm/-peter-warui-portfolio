import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const projectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().min(1),
  liveUrl: z.union([z.literal(""), z.string().url()]).optional(),
  githubUrl: z.union([z.literal(""), z.string().url()]).optional(),
  technologies: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

const codeStreams = [
  ["AUTH_OK :: 0x7F3A", "sudo audit --network", "PACKET 10.0.0.8 > 443", "hash: 8f2d...a91c", "TLS_HANDSHAKE: VALID", "route --trace eth0", "FIREWALL [ACTIVE]", "ssh-keygen -t ed25519", "01001101 01000001", "scan: 192.168.1.0/24", "cipher=AES-256-GCM", "root@sentinel:~$ _", "IDS EVENT: CLEARED", "chmod 600 secrets.key", "0xC0FFEE // SECURE", "monitoring traffic..."],
  ["ENCRYPTION: ENABLED", "nmap -sV localhost", "01001000 01000001", "user@cyberlab:~$", "AUTH TOKEN: ROTATED", "iptables -L --line-numbers", "sha256: a4c1...09ef", "SYSLOG [INFO] online", "tcp 443 ESTABLISHED", "verify --signature", "KEY EXCHANGE: OK", "sudo ufw status", "0xFA11 // DETECTED", "DNS query resolved", "patch --security", "ACCESS GRANTED // 02"],
  ["kernel: integrity OK", "tcpdump -i eth0", "MFA CHALLENGE: PASS", "01010011 01000001", "vault seal --status", "10.0.2.15:22 ACCEPT", "auditd: rules loaded", "rotate-keys --now", "THREAT LEVEL: LOW", "curl -I --secure host", "cert: VALID 365d", "anomaly: none found", "0xDEADBEEF >> SAFE", "sudo fail2ban-client", "log stream --follow", "session encrypted"],
  ["firewall rule: ALLOW", "openssl s_client", "SECURE CHANNEL OPEN", "01000011 01001111", "netstat -an | grep", "ssh: publickey auth", "checksum: MATCH", "policy: least-privilege", "IDS signatures: 1,024", "blocklist updated", "TLS 1.3 // ACTIVE", "sudo journalctl -f", "0xBADC0DE // GUARD", "packet inspection OK", "backup: encrypted", "user@watchtower:~$"],
  ["rootkit scan: clean", "AUTH_FACTOR: SECOND", "01010100 01010010", "tcp port 443: OPEN", "verify-chain --cert", "sandbox: isolated", "syscall audit: PASS", "cryptsetup status", "WAF RULESET: LOADED", "10.1.0.4 >> TRUSTED", "HMAC: VERIFIED", "ssh-agent: locked", "0x51A7 // MONITOR", "egress filter: ON", "security log: synced", "heartbeat: 00:00:01"],
  ["sudo systemctl status", "TOKEN EXPIRED: ROTATE", "01000100 01000001", "reverse proxy: READY", "certbot renew --dry-run", "kernel update: SAFE", "audit trail: APPEND", "deny-by-default: ON", "MALWARE SCAN: CLEAR", "ip route get 1.1.1.1", "key fingerprint: 9A:2C", "zero-trust: VERIFIED", "0xA11CE // DEFENDED", "monitor --processes", "access log: streaming", "session timeout: 15m"],
  ["packet filter: ACTIVE", "gpg --verify release", "01000101 01000011", "auth.log: no alerts", "hash collision: NONE", "service mesh: mTLS", "sudo lynis audit", "CVE CHECK: CURRENT", "resolver: DNSSEC OK", "integrity check: PASS", "0x5EC0 // PROTECTED", "drop invalid packets", "sandbox profile loaded", "memory scan: CLEAN", "policy enforcement: ON", "sysadmin@node:~$"],
  ["encrypted at rest: YES", "snort: rules updated", "01010010 01010100", "port scan: BLOCKED", "privilege audit: PASS", "wireguard: CONNECTED", "logrotate: complete", "session ID: 0x72A1", "SECURITY PATCH: APPLIED", "validate --permissions", "sudo fail2ban-client", "trusted host: CONFIRMED", "0xCAFE // SENTINEL", "network guard: ONLINE", "alert queue: EMPTY", "watchdog: RUNNING"],
];

export default async function AdminPage() {
  const user = await requireAdmin();
  if (!user) redirect("/admin/login");

  const [projects, categories, profile] = await Promise.all([
    prisma.project.findMany({ include: { category: true }, orderBy: { updatedAt: "desc" } }),
    prisma.projectCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.profile.findFirst(),
  ]);

  async function createProject(formData: FormData) {
    "use server";
    if (!await requireAdmin()) throw new Error("Unauthorized");
    const parsed = projectSchema.safeParse({
      title: formData.get("title"),
      description: formData.get("description"),
      categoryId: formData.get("categoryId"),
      liveUrl: formData.get("liveUrl") || "",
      githubUrl: formData.get("githubUrl") || "",
      technologies: formData.get("technologies") || "",
      status: formData.get("status"),
    });
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid project");
    const slug = parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString(36);
    await prisma.project.create({
      data: {
        title: parsed.data.title,
        slug,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId,
        liveUrl: parsed.data.liveUrl || null,
        githubUrl: parsed.data.githubUrl || null,
        technologies: parsed.data.technologies?.split(",").map((item) => item.trim()).filter(Boolean) ?? [],
        status: parsed.data.status,
      },
    });
    revalidatePath("/");
    revalidatePath("/admin");
  }

  async function deleteProject(formData: FormData) {
    "use server";
    if (!await requireAdmin()) throw new Error("Unauthorized");
    await prisma.project.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/");
    revalidatePath("/admin");
  }

  return (
    <main className="admin-shell">
      <div className="admin-code-rain" aria-hidden="true">
        {codeStreams.map((lines, index) => {
          const sequence = lines.join("\n");
          return (
            <div className="admin-code-column" key={index}>
              <div className="admin-code-track">
                <span>{sequence}{"\n"}{sequence}{"\n"}{sequence}</span>
              </div>
            </div>
          );
        })}
      </div>
      <aside className="admin-sidebar"><div className="admin-logo">PW</div><strong>Portfolio Admin</strong><nav><a href="/admin">Overview</a><a href="/admin/projects">Projects</a><a href="/admin/donations">Donations</a><a href="/admin/profile">Profile</a><a href="/admin/media">Media</a><a href="/admin/settings">Settings</a></nav><form action={async () => { "use server"; }}><button className="admin-logout" formAction="/auth/logout">Logout</button></form></aside>
      <section className="admin-content">
        <header className="admin-header"><div><p>ADMIN // OVERVIEW</p><h1>Dashboard</h1></div><span>{user.email}</span></header>
        <div className="stats-grid"><article><span>Total projects</span><strong>{projects.length}</strong></article><article><span>Published</span><strong>{projects.filter((project) => project.status === "PUBLISHED").length}</strong></article><article><span>Drafts</span><strong>{projects.filter((project) => project.status === "DRAFT").length}</strong></article><article><span>Categories</span><strong>{categories.length}</strong></article></div>
        <section className="admin-panel admin-donation-shortcut"><div><h2>Donation management</h2><p className="muted">Review transactions, performance and verified contributions.</p></div><a className="donation-export" href="/admin/donations">Open donations</a></section>
        <div className="admin-grid">
          <section className="admin-panel"><h2>Add project</h2><form action={createProject} className="admin-form"><label>Title<input name="title" required /></label><label>Description<textarea name="description" required /></label><label>Category<select name="categoryId" required>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label>Technologies<input name="technologies" placeholder="Next.js, Prisma, Supabase" /></label><label>Live URL<input name="liveUrl" type="url" /></label><label>GitHub URL<input name="githubUrl" type="url" /></label><label>Status<select name="status"><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label><button type="submit">Create project</button></form></section>
          <section className="admin-panel"><h2>Recent projects</h2><div className="project-list">{projects.length ? projects.map((project) => <article key={project.id}><div><strong>{project.title}</strong><span>{project.category.name}{" // "}{project.status}</span></div><form action={deleteProject}><input type="hidden" name="id" value={project.id} /><button type="submit" className="delete-button">Delete</button></form></article>) : <p className="muted">No projects have been created.</p>}</div></section>
        </div>
      </section>
    </main>
  );
}
