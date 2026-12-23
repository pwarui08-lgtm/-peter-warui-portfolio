CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "Profile" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL DEFAULT 'Peter Warui',
  "headline" TEXT NOT NULL DEFAULT 'Computer Scientist | Full-Stack Developer',
  "introduction" TEXT NOT NULL DEFAULT '',
  "about" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '0143386763',
  "email" TEXT NOT NULL DEFAULT '',
  "profileImageUrl" TEXT,
  "logoUrl" TEXT,
  "cvUrl" TEXT,
  "resumeUrl" TEXT,
  "websiteTitle" TEXT NOT NULL DEFAULT 'Peter Warui | Portfolio',
  "websiteDescription" TEXT NOT NULL DEFAULT 'Professional portfolio of Peter Warui',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProjectCategory" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectCategory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProjectCategory_name_key" ON "ProjectCategory"("name");
CREATE UNIQUE INDEX "ProjectCategory_slug_key" ON "ProjectCategory"("slug");

CREATE TABLE "Project" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "thumbnailUrl" TEXT,
  "posterUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "screenshotUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "technologies" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "liveUrl" TEXT,
  "githubUrl" TEXT,
  "apkUrl" TEXT,
  "storeUrl" TEXT,
  "documentationUrl" TEXT,
  "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
  "categoryId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");
CREATE INDEX "Project_status_idx" ON "Project"("status");
CREATE INDEX "Project_categoryId_idx" ON "Project"("categoryId");
ALTER TABLE "Project" ADD CONSTRAINT "Project_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProjectCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Skill" (
  "id" TEXT NOT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "icon" TEXT,
  "category" TEXT NOT NULL DEFAULT 'Skill',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SocialLink" (
  "id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "icon" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SocialLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SocialLink_platform_key" ON "SocialLink"("platform");

CREATE TABLE "ContactMessage" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "read" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ContactMessage_createdAt_idx" ON "ContactMessage"("createdAt");
