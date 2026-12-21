-- CreateTable
CREATE TABLE "bookings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference_code" TEXT NOT NULL,
    "property" TEXT NOT NULL,
    "stay_type" TEXT NOT NULL,
    "selection_name" TEXT NOT NULL,
    "check_in" TEXT,
    "check_out" TEXT,
    "guests" TEXT NOT NULL,
    "guest_name" TEXT NOT NULL,
    "guest_email" TEXT NOT NULL,
    "guest_phone" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "enquiries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference_code" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "property" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "newsletter_subscribers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'footer',
    "status" TEXT NOT NULL DEFAULT 'subscribed',
    "created_at" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "bookings_reference_code_key" ON "bookings"("reference_code");

-- CreateIndex
CREATE INDEX "idx_bookings_property_created" ON "bookings"("property", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_bookings_email" ON "bookings"("guest_email");

-- CreateIndex
CREATE UNIQUE INDEX "enquiries_reference_code_key" ON "enquiries"("reference_code");

-- CreateIndex
CREATE INDEX "idx_enquiries_created" ON "enquiries"("created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");

-- CreateIndex
CREATE INDEX "idx_newsletter_created" ON "newsletter_subscribers"("created_at" DESC);
