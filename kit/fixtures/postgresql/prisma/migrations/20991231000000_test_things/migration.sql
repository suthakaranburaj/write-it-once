CREATE TABLE "test_things" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "test_things_pkey" PRIMARY KEY ("id")
);

-- The name has to be unique only among the rows that are not deleted.
CREATE UNIQUE INDEX "test_things_name_key" ON "test_things"("name") WHERE "deleted_at" IS NULL;
