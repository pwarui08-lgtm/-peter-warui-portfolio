import Link from "next/link";
import { ArrowDown, ArrowRight, Globe2, Mail, Phone, ShieldCheck, Smartphone, Terminal, Palette } from "lucide-react";
import { prisma } from "@/lib/prisma";
import ContactForm from "@/components/ContactForm";
import DonationSection from "@/components/DonationSection";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function Home() {
  let profile = null;
  let projects: Prisma.ProjectGetPayload<{ include: { category: true } }>[] = [];
  let socialLinks: Awaited<ReturnType<typeof prisma.socialLink.findMany>> = [];

  try {
    [profile, projects, socialLinks] = await Promise.all([
      prisma.profile.findFirst(),
      prisma.project.findMany({
        where: { status: "PUBLISHED" },
        include: { category: true },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
  } catch {}

  const name = profile?.name ?? "PETER WARUI";
  const headline = profile?.headline ?? "Computer Scientist | Full-Stack Developer | Networking Enthusiast | Graphic Designer";
  const introduction = profile?.introduction ?? "I am a computer scientist passionate about building digital solutions, developing modern web and mobile applications, exploring computer networking, and creating visually compelling designs.";
  const skillCards = [
    { title: "Networking & Cybersecurity", description: "Exploring network infrastructure, configuration, security and cybersecurity concepts.", icon: ShieldCheck },
    { title: "Web Development", description: "Building modern, responsive websites and full-stack applications.", icon: Globe2 },
    { title: "Mobile App Development", description: "Designing and developing mobile applications that solve real-world problems.", icon: Smartphone },
    { title: "Graphic Design", description: "Creating posters, branding materials and polished visual content.", icon: Palette },
  ];
  let donationStats: { totalMinor: number; supporters: number; acknowledged: string[] } | null = null;
  try {
    const [totals, supporters, acknowledgements] = await Promise.all([
      prisma.donation.aggregate({
        where: { status: "SUCCESS" },
        _sum: { amountMinor: true },
      }),
      prisma.donation.findMany({
        where: { status: "SUCCESS" },
        distinct: ["email"],
        select: { email: true },
      }),
      prisma.donation.findMany({
        where: { status: "SUCCESS", anonymous: false },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { fullName: true, email: true },
      }),
    ]);
    const seenEmails = new Set<string>();
    const acknowledged = acknowledgements
      .filter((donor) => {
        const key = donor.email.toLowerCase();
        if (seenEmails.has(key)) return false;
        seenEmails.add(key);
        return true;
      })
      .slice(0, 8)
      .map((donor) => donor.fullName);
    donationStats = {
      totalMinor: totals._sum.amountMinor ?? 0,
      supporters: supporters.length,
      acknowledged,
    };
  } catch (error) {
    console.error("Unable to load public donation statistics.", error);
  }

  return (
    <main className="overflow-hidden">
      <div className="cyber-grid" aria-hidden="true" />
      <nav className="site-nav">
        <Link href="/" className="brand"><span>PW</span></Link>
        <div className="nav-links">
          <Link href="#about">About</Link><Link href="#skills">Skills</Link><Link href="#projects">Projects</Link><Link href="#contact">Contact</Link>
        </div>
        <Link href="/admin/login" className="nav-admin" aria-label="Admin login">Admin</Link>
      </nav>

      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <p className="eyebrow"><Terminal size={15} /> SYSTEM ONLINE // PORTFOLIO ACTIVE</p>
          <h1>{name}</h1><p className="headline">{headline}</p><p className="intro">{introduction}</p>
          <div className="hero-actions">
            {profile?.cvUrl ? <a className="btn btn-primary" href={profile.cvUrl} target="_blank" rel="noreferrer"><ArrowDown size={18} /> Download CV</a> : <a className="btn btn-primary" href="#contact"><ArrowDown size={18} /> Download CV</a>}
            <a className="btn btn-secondary" href="#projects">View Projects <ArrowRight size={18} /></a><a className="btn btn-ghost" href="#contact">Contact Me</a>
          </div>
        </div>
        <div className="hero-visual" aria-label="Cybersecurity profile visualization">
          <div className="orb"><div className="orb-ring ring-one" /><div className="orb-ring ring-two" /><div className="orb-core">{profile?.profileImageUrl ? <img src={profile.profileImageUrl} alt={name} /> : <span>PW</span>}</div></div>
          <div className="terminal-card"><div className="terminal-head"><i /><i /><i /><span>peter@portfolio:~</span></div><code><b>$</b> whoami<br />Peter Warui<br /><b>$</b> role --full-stack<br /><b>$</b> status --building_</code></div>
        </div>
      </section>

      <section className="section-shell skills-section" id="skills">
        <div className="section-heading"><p>01 // Core capabilities</p><h2>What I build</h2></div>
        <div className="skill-grid">{skillCards.map((skill) => { const Icon = skill.icon; return <article className="skill-card" key={skill.title}><div className="skill-icon"><Icon /></div><h3>{skill.title}</h3><p>{skill.description}</p><Link href="#projects">Learn more <ArrowRight size={15} /></Link></article>; })}</div>
      </section>

      <section className="section-shell" id="about"><div className="about-panel"><div><p className="eyebrow">02 // About me</p><h2>Engineering ideas into reliable digital systems.</h2></div><p>{profile?.about ?? "My work combines software engineering, design, networking and emerging cybersecurity interests. I enjoy learning continuously and turning practical ideas into accessible, secure and maintainable products."}</p></div></section>

      <section className="section-shell projects-section" id="projects">
        <div className="section-heading"><p>03 // Selected work</p><h2>Featured projects</h2></div>
        {projects.length ? <div className="project-grid">{projects.map((project) => <article className="project-card" key={project.id}><div className="project-preview">{project.thumbnailUrl ? <img src={project.thumbnailUrl} alt="" /> : <span><Terminal /></span>}</div><div className="project-meta"><span>{project.category.name}</span><small>{project.status}</small></div><h3>{project.title}</h3><p>{project.description}</p><div className="tags">{project.technologies.slice(0, 4).map((technology) => <span key={technology}>{technology}</span>)}</div><div className="project-actions">        {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noreferrer">Visit website <ArrowRight size={14} /></a>}{project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer"><Globe2 size={14} /> GitHub</a>}</div></article>)}</div> : <div className="empty-state"><Terminal /><h3>No published projects yet</h3><p>Sign in to the admin dashboard to create and publish your first project.</p></div>}
      </section>

      <section className="section-shell" id="contact"><div className="contact-panel"><div><p className="eyebrow">04 // Initialize connection</p><h2>Let&apos;s build something meaningful.</h2><p>Have a project, collaboration or opportunity? Send a message.</p><div className="contact-links"><a href={`tel:${profile?.phone ?? "0143386763"}`}><Phone /> <span>{profile?.phone ?? "0143386763"}</span></a>      {profile?.email && <a href={`mailto:${profile.email}`}><Mail /> <span>{profile.email}</span></a>}{socialLinks.map((social) => <a href={social.url} target="_blank" rel="noreferrer" key={social.id}><Globe2 /> <span>{social.label}</span></a>)}{!socialLinks.length && <a href="https://github.com/pwarui08-lgtm" target="_blank" rel="noreferrer"><Globe2 /> <span>GitHub</span></a>}</div></div><ContactForm /></div></section>
      <DonationSection stats={donationStats} />
      <footer><span>© {new Date().getFullYear()} Peter Warui</span><span>Built with Next.js + Supabase</span></footer>
    </main>
  );
}
