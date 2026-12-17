-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "albumId" TEXT,
ADD COLUMN     "category" TEXT,
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "EventTranslation" ADD COLUMN     "summary" TEXT;

-- CreateTable
CREATE TABLE "ExperimentCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameGu" TEXT NOT NULL DEFAULT '',
    "nameHi" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExperimentCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Experiment" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "categoryId" TEXT NOT NULL,
    "coverKey" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "simulation" TEXT,
    "level" TEXT,
    "durationMinutes" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Experiment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentTranslation" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "overview" TEXT NOT NULL DEFAULT '',
    "principle" TEXT,
    "materials" TEXT,
    "safety" TEXT,
    "procedure" TEXT,
    "observations" TEXT,
    "explanation" TEXT,
    "conclusion" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExperimentTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ExperimentRelated" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ExperimentRelated_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExperimentCategory_slug_key" ON "ExperimentCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Experiment_slug_key" ON "Experiment"("slug");

-- CreateIndex
CREATE INDEX "Experiment_status_featured_idx" ON "Experiment"("status", "featured");

-- CreateIndex
CREATE INDEX "Experiment_categoryId_status_idx" ON "Experiment"("categoryId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ExperimentTranslation_experimentId_locale_key" ON "ExperimentTranslation"("experimentId", "locale");

-- CreateIndex
CREATE INDEX "_ExperimentRelated_B_index" ON "_ExperimentRelated"("B");

-- CreateIndex
CREATE INDEX "Event_status_featured_idx" ON "Event"("status", "featured");

-- CreateIndex
CREATE INDEX "Event_albumId_idx" ON "Event"("albumId");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "GalleryAlbum"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExperimentCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentTranslation" ADD CONSTRAINT "ExperimentTranslation_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ExperimentRelated" ADD CONSTRAINT "_ExperimentRelated_A_fkey" FOREIGN KEY ("A") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ExperimentRelated" ADD CONSTRAINT "_ExperimentRelated_B_fkey" FOREIGN KEY ("B") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed the Science Lab subject areas (labels only; editable in the admin). Idempotent.
INSERT INTO "ExperimentCategory" ("id", "slug", "nameEn", "nameGu", "nameHi", "sortOrder", "updatedAt") VALUES
  ('expcat_physics', 'physics', 'Physics', 'ભૌતિકશાસ્ત્ર', 'भौतिकी', 10, CURRENT_TIMESTAMP),
  ('expcat_chemistry', 'chemistry', 'Chemistry', 'રસાયણશાસ્ત્ર', 'रसायन विज्ञान', 20, CURRENT_TIMESTAMP),
  ('expcat_astronomy', 'astronomy', 'Astronomy', 'ખગોળશાસ્ત્ર', 'खगोल विज्ञान', 30, CURRENT_TIMESTAMP),
  ('expcat_electronics', 'electronics', 'Electronics', 'ઇલેક્ટ્રોનિક્સ', 'इलेक्ट्रॉनिक्स', 40, CURRENT_TIMESTAMP),
  ('expcat_mathematics', 'mathematics', 'Mathematics', 'ગણિત', 'गणित', 50, CURRENT_TIMESTAMP),
  ('expcat_biology', 'biology', 'Biology', 'જીવવિજ્ઞાન', 'जीव विज्ञान', 60, CURRENT_TIMESTAMP),
  ('expcat_environment', 'environmental-science', 'Environmental Science', 'પર્યાવરણ વિજ્ઞાન', 'पर्यावरण विज्ञान', 70, CURRENT_TIMESTAMP),
  ('expcat_general', 'general-science', 'General Science', 'સામાન્ય વિજ્ઞાન', 'सामान्य विज्ञान', 80, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
