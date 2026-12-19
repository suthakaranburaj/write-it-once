CREATE TYPE "TestStatus" AS ENUM ('open', 'done');

CREATE TABLE "test_things" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "owner_id" UUID,
    "status" "TestStatus" NOT NULL DEFAULT 'open',
    "seen_at" TIMESTAMP(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "test_things_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "test_things_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "test_things" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- The name has to be unique only among the rows that are not deleted.
CREATE UNIQUE INDEX "test_things_name_key" ON "test_things"("name") WHERE "deleted_at" IS NULL;
