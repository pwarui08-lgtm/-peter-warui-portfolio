import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.profile.upsert({
    where: { id: "main-profile" },
    update: {},
    create: {
      id: "main-profile",
      name: "Peter Warui",
      headline: "Computer Scientist | Full-Stack Developer | Networking Enthusiast | Graphic Designer",
      introduction: "I am a computer scientist passionate about building digital solutions, developing modern web and mobile applications, exploring computer networking, and creating visually compelling designs. I am continuously expanding my knowledge in networking with the long-term goal of specializing in cybersecurity.",
      about: "I combine computer science fundamentals, full-stack engineering, mobile development, graphic design and networking practice to create practical, polished digital solutions.",
      phone: "0143386763",
    },
  });

  const names = ["Web Development", "Frontend Development", "Backend Development", "Mobile Applications", "Networking", "Cybersecurity", "Graphic Design"];
  for (const name of names) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await prisma.projectCategory.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  await prisma.socialLink.upsert({
    where: { platform: "GitHub" },
    update: { url: "https://github.com/pwarui08-lgtm", label: "GitHub" },
    create: { platform: "GitHub", label: "GitHub", url: "https://github.com/pwarui08-lgtm", sortOrder: 0 },
  });
  await prisma.socialLink.upsert({
    where: { platform: "TikTok" },
    update: { url: "https://www.tiktok.com/@mathiako-darknet", label: "MATHIAKO DARKNET" },
    create: { platform: "TikTok", label: "MATHIAKO DARKNET", url: "https://www.tiktok.com/@mathiako-darknet", sortOrder: 1 },
  });
}

main().finally(() => prisma.$disconnect());
